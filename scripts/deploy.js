const { ethers } = require("hardhat");
require("dotenv").config();

async function main() {
  console.log("Deploying ScrollMintERC721...");
  
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.getBalance()).toString());

  // Get relayer address from env or use deployer for testing
  const relayerAddress = process.env.RELAYER_ADDRESS || deployer.address;
  console.log("Relayer address:", relayerAddress);

  const ScrollMintERC721 = await ethers.getContractFactory("ScrollMintERC721");
  const nftContract = await ScrollMintERC721.deploy(relayerAddress);
  
  await nftContract.deployed();
  
  console.log("ScrollMintERC721 deployed to:", nftContract.address);
  console.log("Trusted forwarder set to:", relayerAddress);

  // Verify contract on Scrollscan
  if (process.env.SCROLLSCAN_API_KEY) {
    console.log("Waiting for block confirmations...");
    await nftContract.deployTransaction.wait(5);
    
    console.log("Verifying contract on Scrollscan...");
    try {
      await run("verify:verify", {
        address: nftContract.address,
        constructorArguments: [relayerAddress],
      });
      console.log("Contract verified successfully!");
    } catch (error) {
      console.log("Verification failed:", error);
    }
  }

  // Save contract address to .env
  const fs = require('fs');
  const envPath = '.env';
  let envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
  
  // Update or add CONTRACT_ADDRESS
  if (envContent.includes('CONTRACT_ADDRESS=')) {
    envContent = envContent.replace(/CONTRACT_ADDRESS=.*/, `CONTRACT_ADDRESS=${nftContract.address}`);
  } else {
    envContent += `\nCONTRACT_ADDRESS=${nftContract.address}\n`;
  }
  
  fs.writeFileSync(envPath, envContent);
  console.log("Contract address saved to .env file");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
  