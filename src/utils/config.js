import sepolia from './sepolia.json';

// Network configuration (sepolia)
export const NETWORK = {
	name: sepolia.network,
	chainId: sepolia.chainId,
};

export const caseFactoryAddress = sepolia.contracts.CaseFactory.address;

export const caseFactoryABI = sepolia.contracts.CaseFactory.abi;
export const caseABI = sepolia.contracts.Case.abi;

// Optional: a default Case instance that may exist on-chain (not required by app flows)
export const defaultCaseAddress = sepolia.contracts.Case.address;

// Explorer helpers for quick navigation (Sepolia Etherscan)
export const explorer = {
	base: 'https://sepolia.etherscan.io',
	address: (addr) => `https://sepolia.etherscan.io/address/${addr}`,
	tx: (hash) => `https://sepolia.etherscan.io/tx/${hash}`,
	blocks: () => 'https://sepolia.etherscan.io/blocks',
};