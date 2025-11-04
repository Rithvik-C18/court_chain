import { useState } from 'react';

function EvidenceList({ contract, isJudge, isCaseClosed, evidenceList, custodyLogs, loading, onTransaction }) {
    const [visibleCustodyId, setVisibleCustodyId] = useState(null);

    const handleLogView = async (evidenceId) => {
        const txFunction = () => contract.logEvidenceView(evidenceId);
        await onTransaction(txFunction, `Logging view for Evidence #${evidenceId}...`);
    };
    const handleSetAdmissibility = async (evidenceId, status) => {
        const txFunction = () => contract.setEvidenceAdmissibility(evidenceId, status);
        await onTransaction(txFunction, `Setting admissibility for Evidence #${evidenceId}...`);
    };

    if (loading) return <div className="component"><h3>Loading Evidence...</h3></div>;
    return (
        <div className="component">
            <h3>Submitted Evidence</h3>
            {evidenceList.length === 0 ? (<p>No evidence has been submitted yet.</p>) : (
                <ul className="evidence-list">
                    {evidenceList.map((evidence) => {
                        const evidenceId = Number(evidence.id);
                        const relevantLogs = custodyLogs.filter(log => Number(log.args.evidenceId) === evidenceId);
                        return (
                            <li key={evidenceId} className="evidence-item">
                                <div className={`status-tag ${evidence.isAdmissible ? 'admissible' : 'inadmissible'}`}>{evidence.isAdmissible ? 'Admissible' : 'Inadmissible'}</div>
                                <p><strong>ID:</strong> {evidenceId}</p>
                                <p><strong>Description:</strong> {evidence.description}</p>
                                <p><strong>File:</strong> <a href={`https://gateway.pinata.cloud/ipfs/${evidence.ipfsCid}`} target="_blank" rel="noopener noreferrer">View on IPFS</a></p>
                                <div className="evidence-actions">
                                    <button onClick={() => setVisibleCustodyId(visibleCustodyId === evidenceId ? null : evidenceId)}>{visibleCustodyId === evidenceId ? 'Hide' : 'Show'} Custody Trail</button>
                                    <button className="log-view-btn" onClick={() => handleLogView(evidenceId)}>Log My View</button>
                                </div>
                                {isJudge && !isCaseClosed && (
                                     <div className="judge-actions">
                                        <h4>Judge Controls:</h4>
                                        <button className="admissible-btn" onClick={() => handleSetAdmissibility(evidenceId, true)}>Mark Admissible</button>
                                        <button className="inadmissible-btn" onClick={() => handleSetAdmissibility(evidenceId, false)}>Mark Inadmissible</button>
                                    </div>
                                )}
                                {visibleCustodyId === evidenceId && (
                                    <div className="custody-trail">
                                        <h4>Chain of Custody for Evidence #{evidenceId}</h4>
                                        <ul>
                                            {relevantLogs.map((log, index) => (
                                                <li key={index}>
                                                    <strong>Action:</strong> {log.args.action}<br/>
                                                    <strong>By:</strong> {log.args.accessor}<br/>
                                                    <strong>At:</strong> {new Date(Number(log.args.timestamp) * 1000).toLocaleString()}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}
export default EvidenceList;