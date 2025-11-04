import { useState } from 'react';
import { ethers } from 'ethers';

function Participants({ contract, onTransaction }) {
    const [address, setAddress] = useState('');
    const [role, setRole] = useState('PROSECUTION_ROLE');

    const addParticipant = async (e) => {
        e.preventDefault();
        if (!contract || !address) return;

        // --- FIX: Add this validation block ---
        // Check if the provided string is a valid Ethereum address before proceeding.
        if (!ethers.isAddress(address)) {
            alert("Error: The provided input is not a valid Ethereum address. Please check and try again.");
            return; // Stop the function here if the address is invalid
        }
        // --- END OF FIX ---

        const txFunction = () => {
            const roleBytes = ethers.id(role);
            return contract.grantRole(roleBytes, address); // The function is likely grantRole, not addParticipant based on common patterns
        };

        await onTransaction(txFunction, `Granting ${role} to ${address}...`);
        setAddress('');
    };

    return (
        <div className="component">
            <h3>Manage Participants (Judge Only)</h3>
            <form onSubmit={addParticipant}>
                <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} placeholder="0x..." required />
                <select value={role} onChange={(e) => setRole(e.target.value)}>
                    <option value="PROSECUTION_ROLE">Prosecution</option>
                    <option value="DEFENSE_ROLE">Defense</option>
                    <option value="INVESTIGATOR_ROLE">Investigator</option>
                </select>
                <button type="submit">Add Participant</button>
            </form>
        </div>
    );
}

export default Participants;