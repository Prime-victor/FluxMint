// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ScrollMintERC721 is ERC721, EIP712, Ownable {
    using ECDSA for bytes32;
    
    string private constant SIGNING_DOMAIN = "ScrollMint";
    string private constant SIGNATURE_VERSION = "1";
    
    uint256 private _tokenIdCounter;
    address public trustedForwarder;
    
    // Mapping to prevent replay attacks
    mapping(bytes => bool) public usedSignatures;
    
    // Token metadata
    mapping(uint256 => string) private _tokenURIs;
    
    event LazyMinted(
        address indexed to,
        uint256 indexed tokenId,
        string tokenURI,
        address relayer
    );
    
    modifier onlyTrustedForwarder() {
        require(msg.sender == trustedForwarder, "Caller is not trusted forwarder");
        _;
    }
    
    constructor(address forwarder) 
        ERC721("ScrollMintNFT", "SCRM") 
        EIP712(SIGNING_DOMAIN, SIGNATURE_VERSION) 
    {
        trustedForwarder = forwarder;
        _transferOwnership(msg.sender);
    }
    
    function setTrustedForwarder(address forwarder) external onlyOwner {
        trustedForwarder = forwarder;
    }
    
    struct MintRequest {
        address to;
        string tokenURI;
        uint256 nonce;
        uint256 deadline;
    }
    
    function _hash(MintRequest calldata request) internal view returns (bytes32) {
        return _hashTypedDataV4(keccak256(abi.encode(
            keccak256("MintRequest(address to,string tokenURI,uint256 nonce,uint256 deadline)"),
            request.to,
            keccak256(bytes(request.tokenURI)),
            request.nonce,
            request.deadline
        )));
    }
    
    function verify(MintRequest calldata request, bytes memory signature) 
        public 
        view 
        returns (address) 
    {
        require(block.timestamp <= request.deadline, "Request expired");
        bytes32 digest = _hash(request);
        return ECDSA.recover(digest, signature);
    }
    
    function lazyMint(
        address to,
        string memory tokenURI,
        uint256 nonce,
        uint256 deadline,
        bytes memory signature
    ) external onlyTrustedForwarder returns (uint256) {
        require(!usedSignatures[signature], "Signature already used");
        require(block.timestamp <= deadline, "Mint request expired");
        
        MintRequest memory request = MintRequest({
            to: to,
            tokenURI: tokenURI,
            nonce: nonce,
            deadline: deadline
        });
        
        address signer = verify(request, signature);
        require(signer == to, "Invalid signature");
        
        usedSignatures[signature] = true;
        
        uint256 tokenId = _tokenIdCounter;
        _tokenIdCounter++;
        
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenURI);
        
        emit LazyMinted(to, tokenId, tokenURI, msg.sender);
        return tokenId;
    }
    
    function tokenURI(uint256 tokenId) 
        public 
        view 
        virtual 
        override 
        returns (string memory) 
    {
        require(_exists(tokenId), "ERC721Metadata: URI query for nonexistent token");
        return _tokenURIs[tokenId];
    }
    
    function _setTokenURI(uint256 tokenId, string memory _tokenURI) internal virtual {
        require(_exists(tokenId), "ERC721Metadata: URI set of nonexistent token");
        _tokenURIs[tokenId] = _tokenURI;
    }
    
    function totalSupply() public view returns (uint256) {
        return _tokenIdCounter;
    }
}