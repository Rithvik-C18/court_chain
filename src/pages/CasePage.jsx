import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ethers } from 'ethers';
import { caseABI, explorer } from '../utils/config';
import Participants from '../components/Participants';
import AddEvidence from '../components/AddEvidence';
import EvidenceList from '../components/EvidenceList';
import LoadingModal from '../components/LoadingModal';

const STATUS_MAP = ["Initial Filing", "Discovery", "Trial", "Verdict Delivered", "Closed"];

function CasePage({ provider, account }) {
    const { caseAddress } = useParams();
    const [contract, setContract] = useState(null);
    const [isJudge, setIsJudge] = useState(false);
    const [caseName, setCaseName] = useState('');
    const [currentStatus, setCurrentStatus] = useState(0);
    const [evidenceList, setEvidenceList] = useState([]);
    const [custodyLogs, setCustodyLogs] = useState([]);
    const [verdictText, setVerdictText] = useState('');
    const [newVerdict, setNewVerdict] = useState('');
    const [loading, setLoading] = useState(true);
    const [isTxLoading, setIsTxLoading] = useState(false);
    const [txMessage, setTxMessage] = useState('');

    const fetchAllCaseData = async (contractInstance) => {
        if (!contractInstance) return;
        try {
            setLoading(true);
            const name = await contractInstance.caseName();
            const status = await contractInstance.currentStatus();
            setCaseName(name);
            setCurrentStatus(Number(status));
            const count = Number(await contractInstance.evidenceCount());
            const evidenceItems = [];
            for (let i = 1; i <= count; i++) {
                const item = await contractInstance.evidenceCollection(i);
                // normalize shape
                evidenceItems.push({
                    id: Number(item.id),
                    description: item.description,
                    filetype: item.filetype,
                    ipfsCid: item.ipfsCid,
                    submittedBy: item.submittedBy,
                    timestamp: Number(item.timestamp),
                    isAdmissible: Boolean(item.isAdmissible),
                });
            }
            setEvidenceList(evidenceItems);
            const logFilter = contractInstance.filters.CustodyEvent();
            const logs = await contractInstance.queryFilter(logFilter);
            setCustodyLogs(logs);

            // Load latest court order as current verdict text (if any)
            const orderCount = Number(await contractInstance.courtOrderCount());
            if (orderCount > 0) {
                const last = await contractInstance.courtOrders(orderCount - 1);
                setVerdictText(last.orderText);
            } else {
                setVerdictText('');
            }
        } catch (error) {
            console.error("Failed to fetch case data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const loadCase = async () => {
            if (provider && account) {
                                const signer = await provider.getSigner();
                                const caseContract = new ethers.Contract(caseAddress, caseABI, signer);
                                setContract(caseContract);
                                // Prefer reading the role id from the contract, fallback to hash if not available
                                const judgeRole = (typeof caseContract.JUDGE_ROLE === 'function')
                                    ? await caseContract.JUDGE_ROLE()
                                    : ethers.id("JUDGE_ROLE");
                                setIsJudge(await caseContract.hasRole(judgeRole, account));
                await fetchAllCaseData(caseContract);
            }
        };
        loadCase();
    }, [provider, account, caseAddress]);

    const handleTransaction = async (txFunction, loadingMessage) => {
        setIsTxLoading(true);
        setTxMessage(loadingMessage || 'Processing transaction...');
        try {
            const tx = await txFunction();
            await tx.wait();
            setTxMessage('Transaction successful! Refreshing data...');
            await fetchAllCaseData(contract);
        } catch (error) {
            console.error("Transaction failed:", error);
            setTxMessage(`Error: ${error.reason || "An unknown error occurred."}`);
        }
        setTimeout(() => setIsTxLoading(false), 4000);
    };
    
    const handleSetStatus = async (newStatus) => {
        const txFunction = () => contract.setCaseStatus(newStatus);
        await handleTransaction(txFunction, `Changing status to ${STATUS_MAP[newStatus]}...`);
    };

    // Derived permissions based on status
    const isClosed = currentStatus === 4; // Closed
    const canSubmitEvidence = currentStatus <= 2; // up to Trial
    const canManageParticipants = isJudge && !isClosed;
    const canPublishVerdict = isJudge && currentStatus < 4; // allow until closed

    const publishFinalOutcome = async () => {
        if (!contract || !newVerdict.trim()) return;
        // First publish the final outcome as a court order
        await handleTransaction(
            () => contract.issueOrder(newVerdict.trim()),
            'Publishing final outcome...'
        );
        // Then ensure status is set to Verdict Delivered (3)
        if (currentStatus < 3) {
            await handleTransaction(
                () => contract.setCaseStatus(3),
                'Updating status to Verdict Delivered...'
            );
        }
        setNewVerdict('');
    };

    const moveToTrial = async () => {
        if (!contract) return;
        await handleTransaction(() => contract.setCaseStatus(2), 'Moving case to Trial...');
    };

    const closeCase = async () => {
        if (!contract) return;
        await handleTransaction(() => contract.setCaseStatus(4), 'Closing case...');
    };

    return (
        <div>
            {isTxLoading && <LoadingModal message={txMessage} />}
            <Link to="/" className="back-link">&larr; Back to Dashboard</Link>
            
            <div className="case-header component">
                <h2>{caseName}</h2>
                <p><strong>Status:</strong> {STATUS_MAP[currentStatus]}</p>
                <p>
                    <strong>Address:</strong> {caseAddress}
                    {' '}<a href={explorer.address(caseAddress)} target="_blank" rel="noopener noreferrer">View on Etherscan</a>
                </p>
            </div>

            {contract && (
                <>
                    {isJudge && (
                        <div className="component">
                            <h3>Judge Controls: Change Case Status</h3>
                            <select value={currentStatus} onChange={(e) => handleSetStatus(parseInt(e.target.value))}>
                                {STATUS_MAP.map((status, index) => (<option key={index} value={index}>{status}</option>))}
                            </select>
                        </div>
                    )}
                    {canManageParticipants && <Participants contract={contract} onTransaction={handleTransaction} />}

                    {/* Trial controls */}
                    {isJudge && currentStatus < 2 && (
                        <div className="component">
                            <h3>Trial</h3>
                            <p>Move the case into the Trial phase when you’re ready to proceed with hearings.</p>
                            <button onClick={moveToTrial}>Move to Trial</button>
                        </div>
                    )}

                    {/* Verdict publishing */}
                    <div className="component">
                        <h3>Final Outcome</h3>
                        {verdictText ? (
                            <div style={{ whiteSpace: 'pre-wrap' }}>
                                {verdictText}
                            </div>
                        ) : (
                            <p>No final outcome published yet.</p>
                        )}
                        {canPublishVerdict && (
                            <div style={{ marginTop: 12 }}>
                                <textarea
                                    rows={5}
                                    style={{ width: '100%' }}
                                    placeholder="Write the final outcome (stored on-chain as a court order)"
                                    value={newVerdict}
                                    onChange={(e) => setNewVerdict(e.target.value)}
                                />
                                <button disabled={!newVerdict.trim()} onClick={publishFinalOutcome}>Publish Final Outcome</button>
                            </div>
                        )}
                    </div>

                    {/* Close case */}
                    {isJudge && currentStatus >= 3 && !isClosed && (
                        <div className="component">
                            <h3>Close Case</h3>
                            <p>Closing a case disables participant management and evidence submissions.</p>
                            <button onClick={closeCase}>Close Case</button>
                        </div>
                    )}
                    {isClosed && (
                        <div className="component">
                            <h3>Case is Closed</h3>
                            <p>No further changes are allowed by the UI.</p>
                        </div>
                    )}

                    {/* Evidence submission allowed only before or during Trial */}
                    {canSubmitEvidence && (
                        <AddEvidence contract={contract} onTransaction={handleTransaction} />
                    )}

                    <EvidenceList
                        contract={contract}
                        isJudge={isJudge}
                        isCaseClosed={isClosed}
                        evidenceList={evidenceList}
                        custodyLogs={custodyLogs}
                        loading={loading}
                        onTransaction={handleTransaction}
                    />
                </>
            )}
        </div>
    );
}

export default CasePage;