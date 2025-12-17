// src/pages/LabelingPage.jsx
import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import ReportTextSection from '../components/ReportTextSection';
import CodeTable from '../components/CodeTable';
import { useAuth } from '../contexts/AuthContext';

// Initial table structures (headers only, data will be fetched)
const initialCptTableHeaders = [ /* ... as before ... */ 
    { label: 'CPT Codes', key: 'code_value' },
    { label: 'Description', key: 'description' },
    { label: 'Modifiers', key: 'modifier', className: 'text-center' },
    { label: 'Score', key: 'score' },
];
const initialIcdTableHeaders = [ /* ... as before ... */ 
    { label: 'ICD Codes', key: 'code_value' },
    { label: 'Description', key: 'description' },
    { label: 'Score', key: 'score' },
];
const initialHcpcsTableHeaders = [ /* ... as before ... */ 
    { label: 'HCPCS Codes', key: 'code_value' },
    { label: 'Description', key: 'description' },
    { label: 'Modifiers', key: 'modifier', className: 'text-center' },
    { label: 'Score', key: 'score' },
];

const LabelingPage = () => {
    const { authToken, API_BASE_URL } = useAuth();

    const [currentReportId, setCurrentReportId] = useState(1);
    const [currentReport, setCurrentReport] = useState(null);
    const [reportError, setReportError] = useState('');
    const [reportIsLoading, setReportIsLoading] = useState(false);

    const [searchTerm, setSearchTerm] = useState('');
    const [lastSelectedReportText, setLastSelectedReportText] = useState('');
    const [primedTableType, setPrimedTableType] = useState(null);
    const [textToHighlightInReport, setTextToHighlightInReport] = useState('');

    const [cptData, setCptData] = useState([]);
    const [icdData, setIcdData] = useState([]);
    const [hcpcsData, setHcpcsData] = useState([]);

    // --- Fetch Report and Labeled Codes (useEffect remains the same) ---
    useEffect(() => {
        if (!currentReportId || !authToken) {
            setCurrentReport(null); setCptData([]); setIcdData([]); setHcpcsData([]);
            return;
        }
        const fetchReportAndCodes = async () => {
            setReportIsLoading(true); setReportError('');
            try {
                const reportResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}`, { headers: { 'Authorization': `Bearer ${authToken}` } });
                if (!reportResponse.ok) { const errorData = await reportResponse.json().catch(() => ({detail: "Err report"})); throw new Error(errorData.detail || `Report fetch failed`); }
                const reportData = await reportResponse.json(); setCurrentReport(reportData);
                const codesResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}/labeled_codes/`, { headers: { 'Authorization': `Bearer ${authToken}` } });
                if (!codesResponse.ok) { const errorData = await codesResponse.json().catch(() => ({detail: "Err codes"})); throw new Error(errorData.detail || `Codes fetch failed`); }
                const allLabeledCodes = await codesResponse.json();
                setCptData(allLabeledCodes.filter(code => code.code_type === 'CPT'));
                setIcdData(allLabeledCodes.filter(code => code.code_type === 'ICD'));
                setHcpcsData(allLabeledCodes.filter(code => code.code_type === 'HCPCS'));
            } catch (error) {
                console.error("Error fetching:", error); setReportError(error.message);
                setCurrentReport(null); setCptData([]); setIcdData([]); setHcpcsData([]);
            } finally { setReportIsLoading(false); }
        };
        fetchReportAndCodes();
    }, [currentReportId, authToken, API_BASE_URL]);

    // --- Event Handlers (handleSearchChange, handleTextSelect, etc. remain the same) ---
    const handleSearchChange = (event) => setSearchTerm(event.target.value);
    const handleTextSelect = (text) => { setLastSelectedReportText(text); setTextToHighlightInReport(''); };
    const handlePrimeTableForAdd = (tableType) => { setPrimedTableType(tableType); setTextToHighlightInReport(''); };
    const handleSetTextToHighlight = (text) => { setTextToHighlightInReport(text); setPrimedTableType(null); setLastSelectedReportText(''); };
    const handleSaveRow = async (tableType, rowToSave) => { /* ... (no structural change from your last correct version) ... */ 
        if (!currentReportId) { setReportError("No report selected."); return; }
        setReportIsLoading(true); setReportError('');
        const { isNew, id, ...rowData } = rowToSave;
        const endpointPath = isNew ? `${API_BASE_URL}/reports/${currentReportId}/labeled_codes/` : `${API_BASE_URL}/labeled_codes/${id}`;
        const method = isNew ? 'POST' : 'PUT';
        const payload = { code_type: tableType, code_value: rowData.code_value || rowData.code, description: rowData.description, modifier: rowData.modifier, score: rowData.score,};
        try {
            const response = await fetch(endpointPath, { method: method, headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}` }, body: JSON.stringify(payload) });
            if (!response.ok) { const errorData = await response.json().catch(() => ({detail: "Save err"})); throw new Error(errorData.detail || `Failed to save`); }
            const codesResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}/labeled_codes/`, { headers: { 'Authorization': `Bearer ${authToken}` } });
            if (!codesResponse.ok) throw new Error('Refetch failed.');
            const allLabeledCodes = await codesResponse.json();
            setCptData(allLabeledCodes.filter(code => code.code_type === 'CPT'));
            setIcdData(allLabeledCodes.filter(code => code.code_type === 'ICD'));
            setHcpcsData(allLabeledCodes.filter(code => code.code_type === 'HCPCS'));
        } catch (error) { console.error("Save err:", error); setReportError(error.message);
        } finally { setReportIsLoading(false); setPrimedTableType(null); }
    };
    const handleDeleteRow = async (tableType, rowIdToDelete) => { /* ... (no structural change from your last correct version) ... */ 
        if (typeof rowIdToDelete === 'string' && rowIdToDelete.startsWith('new-')) { setPrimedTableType(null); return; }
        setReportIsLoading(true); setReportError('');
        try {
            const response = await fetch(`${API_BASE_URL}/labeled_codes/${rowIdToDelete}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${authToken}` } });
            if (response.status === 204) { console.log(`Deleted ${rowIdToDelete}`);} else if (!response.ok) { let errData; try {errData = await response.json();}catch(e){errData={detail:response.statusText};} throw new Error(errData.detail || `Delete failed`);}
            if (currentReportId) {
                const codesResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}/labeled_codes/`, { headers: { 'Authorization': `Bearer ${authToken}` } });
                if (!codesResponse.ok) throw new Error('Refetch failed post-delete.');
                const allLabeledCodes = await codesResponse.json();
                setCptData(allLabeledCodes.filter(code => code.code_type === 'CPT'));
                setIcdData(allLabeledCodes.filter(code => code.code_type === 'ICD'));
                setHcpcsData(allLabeledCodes.filter(code => code.code_type === 'HCPCS'));
            }
        } catch (error) { console.error("Delete err:", error); setReportError(error.message);
        } finally { setReportIsLoading(false); }
    };

    const reportDisplayText = currentReport ? /* ... (no change) ... */
        `Title: ${currentReport.title || 'N/A'}\n\n` +
        `Examination: ${currentReport.examination_text || ''}\n\n` +
        `Indications: ${currentReport.indications_text || ''}\n\n` +
        `Technique: ${currentReport.technique_text || ''}\n\n` +
        `Findings: ${currentReport.findings_text || ''}\n\n` +
        `Impression: ${currentReport.impression_text || ''}`
        : "Select a report to start labeling.";

    const reportSelectionForTesting = ( /* ... (no change from your previous version, just ensure it's well-placed) ... */
        <div className="my-4 p-2 bg-gray-100 rounded">
            <label htmlFor="reportIdSelect" className="mr-2 text-sm font-medium text-slate-700">Select Report ID (for testing):</label>
            <select id="reportIdSelect" value={currentReportId || ""} onChange={(e) => setCurrentReportId(Number(e.target.value) || null)} className="p-1 border border-slate-300 rounded text-sm focus:ring-sky-500 focus:border-sky-500">
                <option value="">-- Select Report --</option>
                <option value={1}>Report 1</option> <option value={2}>Report 2</option> <option value={3}>Report 3</option>
            </select>
            {reportIsLoading && currentReportId && <span className="ml-2 text-sm text-sky-600 animate-pulse">Loading...</span>}
        </div>
    );
    
    // The main container for LabelingPage content.
    // The `p-6` was on the `main` tag you had. `AppLayout` also has `p-6`.
    // If `AppLayout`'s padding is sufficient, this can be removed or adjusted.
    // `space-y-6` adds vertical spacing between direct children.
    return (
        <div className="flex flex-col"> {/* Removed h-full to allow AppLayout to control height and scroll */}
            <Header searchTerm={searchTerm} onSearchChange={handleSearchChange} />
            
            {/* Report Selector and Error Display Area */}
            <div className="px-6"> {/* Added padding to match content area */}
                {reportSelectionForTesting}
                {reportError && <div className="p-3 bg-red-100 border border-red-300 text-red-700 rounded-md text-sm mb-4">{reportError}</div>}
            </div>
            
            {/* Main two-column layout for report text and code tables */}
            <div className="flex flex-col lg:flex-row gap-6 px-6 pb-6 flex-1"> {/* `flex-1` makes this section try to take remaining space if parent is flex */}
                <div className="lg:w-1/2 w-full flex flex-col">
                    <ReportTextSection
                        reportText={reportDisplayText}
                        onTextSelect={handleTextSelect}
                        textToHighlightInReport={textToHighlightInReport}
                        className="flex-1 overflow-y-auto" // Allow internal scroll if content is too long
                    />
                </div>
                <section className="lg:w-1/2 w-full flex flex-col space-y-6">
                    {primedTableType && (
                        <div className="p-3 bg-sky-100 border border-sky-300 text-sky-700 rounded-md text-sm">
                            Table "{primedTableType}" is ready. Select text from the report to update the new row's description.
                        </div>
                    )}
                    {/* This div will now allow the tables to scroll if they collectively overflow */}
                    <div className="flex-1 space-y-6 overflow-y-auto">
                        <CodeTable headers={initialCptTableHeaders} data={cptData} searchTerm={searchTerm} onSaveRow={handleSaveRow} onDeleteRow={handleDeleteRow} tableType="CPT" onPrimeTableForAdd={handlePrimeTableForAdd} primedTableType={primedTableType} lastSelectedReportText={lastSelectedReportText} onSetTextToHighlight={handleSetTextToHighlight} keyPrefix="cpt" />
                        <CodeTable headers={initialIcdTableHeaders} data={icdData} searchTerm={searchTerm} onSaveRow={handleSaveRow} onDeleteRow={handleDeleteRow} tableType="ICD" onPrimeTableForAdd={handlePrimeTableForAdd} primedTableType={primedTableType} lastSelectedReportText={lastSelectedReportText} onSetTextToHighlight={handleSetTextToHighlight} keyPrefix="icd" />
                        <CodeTable headers={initialHcpcsTableHeaders} data={hcpcsData} searchTerm={searchTerm} onSaveRow={handleSaveRow} onDeleteRow={handleDeleteRow} tableType="HCPCS" onPrimeTableForAdd={handlePrimeTableForAdd} primedTableType={primedTableType} lastSelectedReportText={lastSelectedReportText} onSetTextToHighlight={handleSetTextToHighlight} keyPrefix="hcpcs" />
                    </div>
                </section>
            </div>
        </div>
    );
};
export default LabelingPage;