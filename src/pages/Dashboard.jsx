import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { caseFactoryAddress, caseFactoryABI, caseABI, explorer } from '../utils/config';
import LoadingModal from '../components/LoadingModal';

function Dashboard({ provider, account }) {
  const [factoryContract, setFactoryContract] = useState(null);
  const [cases, setCases] = useState([]);
  const [newCaseName, setNewCaseName] = useState('');
  const [newJudgeAddress, setNewJudgeAddress] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

  const loadCases = async (currentProvider) => {
    if (!currentProvider) return;
    try {
      const contract = new ethers.Contract(caseFactoryAddress, caseFactoryABI, currentProvider);
      const caseAddresses = await contract.getDeployedCases();
      if (caseAddresses.length === 0) {
        setCases([]);
        return;
      }
      const caseDetails = await Promise.all(
        caseAddresses.map(async (address) => {
          const caseContract = new ethers.Contract(address, caseABI, currentProvider);
          const name = await caseContract.caseName();
          return { address, name };
        })
      );
      setCases(caseDetails.reverse());
    } catch (error) {
        if (error.code === 'BAD_DATA') setCases([]);
        else console.error("Error loading cases:", error);
    }
  };
  
  // CORRECTED useEffect HOOK
  useEffect(() => {
    const initializeContract = async () => {
      if (provider && account) {
        const browserProvider = new ethers.BrowserProvider(window.ethereum);
        const signer = await browserProvider.getSigner(); // Awaiting the signer
        const contract = new ethers.Contract(caseFactoryAddress, caseFactoryABI, signer);
        setFactoryContract(contract);
        loadCases(provider);
      }
    };
    
    initializeContract();
  }, [provider, account]);

  const handleCreateCase = async (e) => {
    e.preventDefault();
    if (!factoryContract) return alert("Contract not ready. Please ensure your wallet is connected.");
    
    setIsLoading(true);
    setMessage('Creating new case... Please confirm in your wallet.');

    try {
      const tx = await factoryContract.createCase(newCaseName, newJudgeAddress);
      setMessage('Transaction sent. Waiting for confirmation...');
      await tx.wait();
      setMessage('Case created successfully! Refreshing list...');
      await loadCases(provider);
      setNewCaseName('');
      setNewJudgeAddress('');
    } catch (error) {
      console.error("ERROR DURING CASE CREATION:", error);
      setMessage(`Error: ${error.reason || "Transaction failed."}`);
    } finally {
      setTimeout(() => setIsLoading(false), 3000);
    }
  };

  return (
    <div>
      {isLoading && <LoadingModal message={message} />}
      <div className="component">
        <h3>Network</h3>
        <p>
          Factory: <code>{caseFactoryAddress}</code>
          {' '}
          <a href={explorer.address(caseFactoryAddress)} target="_blank" rel="noopener noreferrer">View on Etherscan</a>
          {' '}|{' '}
          <a href={explorer.blocks()} target="_blank" rel="noopener noreferrer">Browse Blocks</a>
        </p>
      </div>
      <div className="component">
        <h3>Create a New Case</h3>
        <form onSubmit={handleCreateCase}>
          <input type="text" placeholder="Case Name (e.g., State v. Smith)" value={newCaseName} onChange={(e) => setNewCaseName(e.target.value)} required />
          <input type="text" placeholder="Initial Judge Address" value={newJudgeAddress} onChange={(e) => setNewJudgeAddress(e.target.value)} required />
          <button type="submit">Create Case</button>
        </form>
      </div>

      <div className="component">
        <h3>Existing Cases</h3>
        {cases.length === 0 ? (<p>No cases found. Create one to get started.</p>) : (
          <ul className="case-list">
            {cases.map((c) => (
              <li key={c.address}>
                <Link to={`/case/${c.address}`}>
                  <strong>{c.name}</strong>
                  <span>{c.address}</span>
                </Link>
                {' '}
                <a href={explorer.address(c.address)} target="_blank" rel="noopener noreferrer">Etherscan</a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
export default Dashboard;