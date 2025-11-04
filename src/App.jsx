import { useState, useEffect } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { NETWORK } from './utils/config';
import Dashboard from './pages/Dashboard';
import CasePage from './pages/CasePage';

function App() {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);

  const connectWallet = async () => {
    try {
      if (!window.ethereum) return alert("Please install MetaMask.");
      const providerInstance = new ethers.BrowserProvider(window.ethereum);
      // Ensure the wallet is on the expected network (Sepolia)
      try {
        const net = await providerInstance.getNetwork();
        if (net.chainId !== BigInt(NETWORK.chainId)) {
          const targetHex = '0x' + Number(NETWORK.chainId).toString(16);
          await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: targetHex }],
          });
        }
      } catch (switchErr) {
        console.error('Network switch failed or was rejected:', switchErr);
        alert(`Please switch your wallet to ${NETWORK.name} to use this app.`);
        return;
      }
      const accounts = await providerInstance.send("eth_requestAccounts", []);
      setAccount(accounts[0]);
      setProvider(providerInstance);
    } catch (error) {
      console.error("Error connecting wallet:", error);
    }
  };

  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.on('accountsChanged', () => window.location.reload());
      window.ethereum.on('chainChanged', () => window.location.reload());
    }
    return () => {
      if (window.ethereum) {
        window.ethereum.removeAllListeners('accountsChanged');
        window.ethereum.removeAllListeners('chainChanged');
      }
    };
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <Link to="/" style={{ textDecoration: 'none', color: 'white' }}><h1>LexisChain</h1></Link>
        {account ? (
          <p><strong>Connected:</strong> {account}</p>
        ) : (
          <button onClick={connectWallet}>Connect Wallet</button>
        )}
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard provider={provider} account={account} />} />
          <Route path="/case/:caseAddress" element={<CasePage provider={provider} account={account} />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;