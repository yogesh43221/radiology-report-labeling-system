// src/pages/ValidationPage.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useReactToPrint } from 'react-to-print';
import { PDFDownloadLink, PDFViewer } from '@react-pdf/renderer';
import pdfMake from 'pdfmake/build/pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';

import { useAuth } from '../contexts/AuthContext'; 

import RankedQuestionsPrintView from '../components/RankedQuestionsPrintView';
import RankedReportPDF from '../components/RankedReportPDF';

if (pdfFonts && pdfFonts.pdfMake && pdfFonts.pdfMake.vfs) {
    pdfMake.vfs = pdfFonts.pdfMake.vfs;
} else if (pdfFonts && pdfFonts.vfs) {
    pdfMake.vfs = pdfFonts.vfs;
} else {
    console.error("Failed to load pdfFonts for pdfmake. Ensure vfs_fonts.js is correctly imported/included.");
}

// Base structure for summaries - content might come from report type definition later
const baseSummariesData = [
  { id: 'summary1', title: 'Radiology Notes Summary 1', author: 'System Generated', text: ["Six fluoroscopic views were submitted for documentation of esophageal dilatation.","The views were obtained in the OR without the presence of a radiologist.","Six fluoroscopic views were submitted for documentation of dilatation.","The views were obtained in the OR without the presence of a radiologist.","The views were obtained in the OR without the presence of a radiologist."]},
  { id: 'summary2', title: 'Radiology Notes Summary 2', author: 'System Generated', text: ["The views were obtained in the OR without the presence of a radiologist.","Six fluoroscopic views were submitted for documentation of esophageal dilatation.","Additional views confirmed the initial findings.","The procedure was completed without immediate complications observed."]},
  { id: 'summary3', title: 'Radiology Notes Summary 3', author: 'System Generated', text: ["Documentation of esophageal dilatation was performed using six fluoroscopic views.","These views were acquired in the operating room setting.","A radiologist was not in attendance during the acquisition of these views.","The submitted views are for record-keeping and documentation of the procedure."]},
];

// Base structure for questions - content might come from report type or be globally defined
const baseQuestionsData = [ 
    { id: 'q1', questionText: "A 45-year-old male presents to the ED after a deep penetrating wound to the left thigh. The wound is 7 cm deep, requiring extensive exploration for potential muscle/neurovascular damage. The surgeon explores under local anesthesia. What CPT code?", answers: [{ id: 'q1a1', text: "CPT Code: 31231 (Nasal endoscopy, diagnostic). ICD: J32.9, R09.81, R07.39. Reasoning: This code describes diagnostic nasal endoscopy.", rank: null }, { id: 'q1a2', text: "Suggests CPT 20100 (Neck wound exploration). Wound is thigh. Consider 27303 (I&D thigh/knee) if infection/hematoma or 20103 (Extremity wound exploration) if purely exploration.", rank: null }, { id: 'q1a3', text: "CPT Code: 20103 (Exploration of penetrating wound; extremity). This code is for deep tissue exploration (fascia/muscle) in an extremity. Local anesthesia included.", rank: null }], isRanked: false },
    { id: 'q2', questionText: "A patient undergoes a screening colonoscopy. A single 5mm polyp is found in the sigmoid colon and removed via snare polypectomy. How to code?", answers: [{ id: 'q2a1', text: "CPT code 45378 (Screening colonoscopy). Polyp removal is part of screening if small/incidental.", rank: null }, { id: 'q2a2', text: "CPT code 45385 (Colonoscopy with snare polypectomy). Since a therapeutic procedure was done, it's no longer just screening.", rank: null }, { id: 'q2a3', text: "CPT code 45380 (Colonoscopy with biopsy) for polyp removal, and G0121 (Screening colonoscopy, non-high risk) if Medicare.", rank: null }], isRanked: false }
];

// Fallback full report text if fetched report data is incomplete
const fallbackFullReportText = {
    mainTitle: "Radiology Full Report", subTitle: "Details N/A", examination: "N/A",
    indications: "N/A", technique: "N/A", findings: "N/A", impression: ["N/A"]
};

const IconPlaceholder = ({ children, className = "inline-block align-middle", style = {} }) => ( <span className={className} style={{ ...style, width: '1.25em', height: '1.25em', marginRight: '0.375em' }} role="img" aria-hidden="true">{children}</span>);
const NotesIcon = () => <IconPlaceholder>📝</IconPlaceholder>;
const SummaryPlaceholderIcon = () => <IconPlaceholder>📄</IconPlaceholder>;
const BackArrowIcon = () => <IconPlaceholder className="inline-block align-middle w-5 h-5">⬅️</IconPlaceholder>;
const CodeSummaryIcon = () => <IconPlaceholder>📊</IconPlaceholder>;
const FutureScopeIcon = () => <IconPlaceholder>🚀</IconPlaceholder>;
const IndexNotesSummaryIcon = () => <IconPlaceholder>📝</IconPlaceholder>;
const IndexCodeSummaryIcon = () => <IconPlaceholder>📊</IconPlaceholder>;
const IndexFutureScopeIcon = () => <IconPlaceholder>🚀</IconPlaceholder>;
const QuestionIcon = () => <IconPlaceholder>❓</IconPlaceholder>;
const PrintIcon = () => <IconPlaceholder>🖨️</IconPlaceholder>;
const NewPDFIcon = () => <IconPlaceholder>📄</IconPlaceholder>;
const PdfMakeIcon = () => <IconPlaceholder>📜</IconPlaceholder>;
const PreviewIcon = () => <IconPlaceholder>👁️</IconPlaceholder>;

const PatientInfoBar = ({ onSaveRanks, isSavingRanks, reportTitle, activeTab }) => {
    const patientInfo = { mrn: '1234567', name: 'Adam James', dob: '02/04/1980', gender: 'Male' }; // Example, should come from report
    const showSaveSummaryRanks = activeTab === 'notesSummary';
    return (
        <div className="bg-slate-200 shadow rounded-lg p-4 flex flex-col sm:flex-row justify-between items-center mb-6 sticky top-0 z-10">
            <div className="flex-grow">
                <h2 className="text-lg font-semibold text-slate-800">Report: {reportTitle || "Select a report"}</h2>
                <div className="flex flex-wrap justify-center sm:justify-start items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                    <span><span className="font-semibold">MRN:</span> {patientInfo.mrn}</span>
                    <span><span className="font-semibold">Name:</span> {patientInfo.name}</span>
                </div>
            </div>
            {showSaveSummaryRanks && (
                <button 
                    onClick={onSaveRanks} 
                    className={`bg-slate-800 hover:bg-slate-900 text-white font-semibold py-2 px-4 rounded-lg transition-colors shadow-sm mt-3 sm:mt-0 sm:ml-4 flex-shrink-0 ${isSavingRanks ? 'opacity-50 cursor-not-allowed' : ''}`}
                    disabled={isSavingRanks}
                >
                    {isSavingRanks ? 'Saving Summaries...' : 'Save Summary Ranks'}
                </button>
            )}
        </div>
    );
};

const SummaryCard = ({ summary, onRankSelect, isRankDisabled }) => { 
    const rankButtons = [1, 2, 3];
    return (
        <div className="bg-white p-4 rounded-lg shadow-md">
            <div className="flex justify-between items-start mb-3">
                <div className="flex items-center"><SummaryPlaceholderIcon /><div><h3 className="text-md font-semibold text-slate-800">{summary.title}</h3><p className="text-xs text-slate-500">{summary.author}</p></div></div>
                <div className="flex items-center space-x-1 flex-shrink-0 self-start sm:self-center mt-1 sm:mt-0">
                    <span className="text-sm font-medium text-slate-600 mr-2">Rank:</span>
                    {rankButtons.map(rank => (<button key={rank} onClick={() => onRankSelect(summary.id, rank)} disabled={isRankDisabled && summary.rank !== rank && summary.rank !== null} className={`w-8 h-8 rounded-md text-sm font-semibold border transition-colors flex items-center justify-center ${summary.rank === rank ? 'bg-sky-600 text-white border-sky-600' : 'bg-slate-200 text-slate-700 border-slate-300 hover:bg-slate-300 disabled:opacity-50 disabled:hover:bg-slate-200'}`}>{rank}</button>))}
                </div>
            </div>
            <ul className="text-sm text-slate-600 leading-relaxed space-y-1 max-h-32 overflow-y-auto pr-2 list-disc list-inside marker:text-slate-700">
                {Array.isArray(summary.text) ? summary.text.map((point, index) => (<li key={index} className="ml-4">{point}</li>)) : <p>{summary.text}</p>}
            </ul>
        </div>
    );
};

const FullReportDisplay = ({ reportData }) => { 
    const dataToDisplay = reportData || fallbackFullReportText; 
    return (
        <div className="bg-white p-6 rounded-lg shadow-lg h-full overflow-y-auto">
            <h1 className="text-xl font-semibold text-slate-800 mb-3">{dataToDisplay.title || dataToDisplay.mainTitle}</h1>
            <h2 className="text-lg font-semibold text-slate-700 border-b pb-2 mb-3">{dataToDisplay.subTitle || "Details"}</h2>
            <div className="space-y-3 text-sm text-slate-600 leading-relaxed">
                {dataToDisplay.examination_text && <div><h3 className="font-semibold text-slate-700 mb-0.5">EXAMINATION:</h3><p>{dataToDisplay.examination_text}</p></div>}
                {dataToDisplay.indications_text && <div><h3 className="font-semibold text-slate-700 mb-0.5">INDICATIONS:</h3><p>{dataToDisplay.indications_text}</p></div>}
                {dataToDisplay.technique_text && <div><h3 className="font-semibold text-slate-700 mb-0.5">TECHNIQUE:</h3><p>{dataToDisplay.technique_text}</p></div>}
                {dataToDisplay.findings_text && <div><h3 className="font-semibold text-slate-700 mb-0.5">FINDINGS:</h3><p>{dataToDisplay.findings_text}</p></div>}
                {dataToDisplay.impression_text && (Array.isArray(dataToDisplay.impression_text) ? 
                    (<div><h3 className="font-semibold text-slate-700 mb-0.5">IMPRESSION:</h3><ol className="list-decimal list-inside space-y-0.5">{dataToDisplay.impression_text.map((item, index) => (<li key={index}>{item}</li>))}</ol></div>) :
                    (<div><h3 className="font-semibold text-slate-700 mb-0.5">IMPRESSION:</h3><p>{dataToDisplay.impression_text}</p></div>))
                }
            </div>
        </div>
    );
};

const AnswerCard = ({ answer, answerIndex, onRankSelect, currentRank }) => { 
    const [isExpanded, setIsExpanded] = useState(false);
    const rankButtons = [1, 2, 3];
    const displayLength = 100;
    const toggleExpand = (e) => { e.stopPropagation(); setIsExpanded(!isExpanded); };
    const displayText = isExpanded || answer.text.length <= displayLength ? answer.text : `${answer.text.substring(0, displayLength)}...`;
    return (
        <div className="bg-slate-50 p-3 rounded-md border border-slate-200 mb-3 flex flex-col justify-between min-h-[150px]">
            <div>
                <div className="flex justify-between items-start mb-2">
                    <h4 className="text-sm font-semibold text-slate-700">Answer {answerIndex + 1}</h4>
                    <div className="flex items-center space-x-1 flex-shrink-0">
                        <span className="text-xs font-medium text-slate-500 mr-1">Rank:</span>
                        {rankButtons.map(rank => (
                            <button 
                                key={rank} 
                                onClick={(e) => { e.stopPropagation(); onRankSelect(answer.id, rank);}} 
                                className={`w-7 h-7 rounded text-xs font-semibold border transition-colors flex items-center justify-center ${currentRank === rank ? 'bg-sky-500 text-white border-sky-500' : 'bg-slate-200 text-slate-600 border-slate-300 hover:bg-slate-300'}`}
                            >
                                {rank}
                            </button>
                        ))}
                    </div>
                </div>
                <p className="text-sm text-slate-600 leading-relaxed whitespace-pre-line">{displayText}</p>
            </div>
            {answer.text.length > displayLength && (<button onClick={toggleExpand} className="text-xs text-sky-600 hover:text-sky-700 mt-2 font-medium self-start">{isExpanded ? 'Show Less' : 'Show More'}</button>)}
        </div>
    );
};

const QuestionBlock = ({ question, onSaveQuestionRanks, isExpandedView = false, onToggleExpand, isListItem = false, isRankedView = false, isSavingQuestionRanks, questionIdForSaving }) => {
    const [answerRanks, setAnswerRanks] = useState(() => {
        const initialRanks = {};
        question.answers.forEach(ans => { initialRanks[ans.id] = ans.rank; });
        return initialRanks;
    });

    useEffect(() => { // Sync internal answerRanks when question prop changes (e.g., ranks fetched from backend)
        const newRanks = {};
        question.answers.forEach(ans => { newRanks[ans.id] = ans.rank; });
        setAnswerRanks(newRanks);
    }, [question.answers]);

    const handleAnswerRankSelect = (answerId, selectedRank) => {
        setAnswerRanks(prevRanks => {
            let newRanks = { ...prevRanks };
            if (newRanks[answerId] === selectedRank) { newRanks[answerId] = null;
            } else {
                for (const ansId in newRanks) { if (ansId !== answerId && newRanks[ansId] === selectedRank) newRanks[ansId] = null; }
                newRanks[answerId] = selectedRank;
            }
            const assignedRanks = Object.values(newRanks).filter(r => r !== null);
            if (question.answers.length === 3 && assignedRanks.length < 3) {
                let availableRanks = [1, 2, 3].filter(r => !assignedRanks.includes(r));
                for (const ans of question.answers) { if (newRanks[ans.id] === null && availableRanks.length > 0) newRanks[ans.id] = availableRanks.shift(); }
            }
            return newRanks;
        });
    };
    
    const allAnswersRankedForThisQuestion = 
        question.answers.length === 3 &&
        Object.values(answerRanks).filter(r => r !== null).length === 3 &&
        new Set(Object.values(answerRanks).filter(r => r !== null)).size === 3;

    const handleSaveClick = () => {
        if (!allAnswersRankedForThisQuestion) {
            alert("Please rank all three answers (1, 2, and 3) uniquely for this question.");
            return;
        }
        onSaveQuestionRanks(question.id, answerRanks);
    };

    if (isListItem) { 
        return (<button onClick={() => onToggleExpand(question.id)} className="block w-full text-left p-4 bg-white hover:bg-slate-50 rounded-lg shadow-md border border-slate-200 transition-all mb-2"><div className="flex justify-between items-center"><span className="font-semibold text-slate-700">Question {question.id.replace('q', '')}</span>{question.isRanked && <span className="bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">Ranked</span>}</div>{!isExpandedView && <p className="text-sm text-slate-500 mt-1 truncate">{question.questionText}</p>}</button>);
    }

    // Full QuestionBlock view (not a list item) - always allow editing, save button always present
    return (
        <div className={`bg-white p-4 rounded-lg shadow-md mb-6 ${isExpandedView && isRankedView ? 'border-2 border-sky-300' : ''}`}>
            <div className="flex justify-between items-center mb-3">
                <h3 className="text-md font-semibold text-slate-800 flex items-center"><QuestionIcon /> Question {question.id.replace('q', '')}</h3>
                <button 
                    onClick={handleSaveClick} 
                    disabled={!allAnswersRankedForThisQuestion || (isSavingQuestionRanks && questionIdForSaving === question.id)}
                    className="bg-sky-600 hover:bg-sky-700 text-white font-medium py-1.5 px-3 rounded-md text-sm disabled:opacity-50"
                >
                    {(isSavingQuestionRanks && questionIdForSaving === question.id) ? 'Saving...' : 'Save Rank'}
                </button>
                {/* Display "Ranked" badge if question.isRanked is true, but doesn't prevent saving again */}
                {question.isRanked && <span className="ml-2 bg-green-100 text-green-700 text-xs font-semibold px-2.5 py-0.5 rounded-full">Previously Saved</span>}
            </div>
            <p className="text-sm text-slate-600 mb-4 whitespace-pre-line">{question.questionText}</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {question.answers.map((answer, index) => (
                    <AnswerCard 
                        key={answer.id} 
                        answer={answer} 
                        answerIndex={index} 
                        onRankSelect={handleAnswerRankSelect} 
                        currentRank={answerRanks[answer.id]} 
                        // Ranks are always editable in the full QuestionBlock view
                        isRankDisabled={false} 
                        isQuestionRankedAndNotInDetailView={false} // Not relevant for full block view
                    />
                ))}
            </div>
        </div>
    );
};


const ValidationPage = () => {
    const { currentUser, API_BASE_URL, authToken, isLoading: authIsLoading } = useAuth();
    const [activeValidationTab, setActiveValidationTab] = useState('index');
    const [activeCodesRankingView, setActiveCodesRankingView] = useState('allQuestions');
    const [questionsData, setQuestionsData] = useState(() => baseQuestionsData.map(q => ({...q, answers: q.answers.map(a => ({...a, rank: null})), isRanked: false })));
    const [expandedRankedQuestionId, setExpandedRankedQuestionId] = useState(null);
    const [currentReport, setCurrentReport] = useState(null);
    const [currentReportId, setCurrentReportId] = useState(null);
    const [summaries, setSummaries] = useState([]); 
    const [isLoadingData, setIsLoadingData] = useState(false);
    const [pageError, setPageError] = useState('');
    const [isSavingSummaryRanks, setIsSavingSummaryRanks] = useState(false);
    const [isSavingQuestionRanks, setIsSavingQuestionRanks] = useState(false);
    const [questionIdForSaving, setQuestionIdForSaving] = useState(null);
    const [saveSuccessMessage, setSaveSuccessMessage] = useState('');

    const rankedQuestionsPrintRef = useRef(null);
    const rankedQuestionsWrapperRef = useRef(null);

    const handlePrintRankedQuestionsHTML = useReactToPrint({ /* ... */ 
        contentRef: rankedQuestionsPrintRef, documentTitle: "Ranked_Report_HTML_View",
        pageStyle: `@page { size: A4; margin: 20mm; } @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`,
        onBeforeGetContent: () => new Promise((resolve) => { if (rankedQuestionsWrapperRef.current) rankedQuestionsWrapperRef.current.style.display = 'block'; setTimeout(resolve, 50); }),
        onAfterPrint: () => { if (rankedQuestionsWrapperRef.current) rankedQuestionsWrapperRef.current.style.display = 'none'; },
    });
    const [showNativePdfPreview, setShowNativePdfPreview] = useState(false);
    const [pdfMakePreviewUrl, setPdfMakePreviewUrl] = useState(null);
    const [showPdfMakePreview, setShowPdfMakePreview] = useState(false);
    const getPdfMakeDocDefinition = useCallback((dataToPrint) => { /* ... as before ... */ 
        if (!dataToPrint || dataToPrint.length === 0) return null;
        const content = [{ text: 'Ranked Questions Report (pdfmake)', style: 'mainTitle' }];
        dataToPrint.forEach((question, index) => {
            if (index > 0) content.push({ canvas: [{ type: 'line', x1: 0, y1: 5, x2: 515, y2: 5, lineWidth: 0.5, lineColor: '#A0AEC0' }], margin: [0, 15, 0, 15] });
            content.push({ text: `Question ${question.id.replace('q', '')}`, style: 'questionNumber' });
            content.push({ text: question.questionText, style: 'questionTextContent' });
            const sortedAnswers = question.answers.slice().sort((a, b) => (a.rank || Infinity) - (b.rank || Infinity));
            const answerBlocks = sortedAnswers.map(answer => ({ table: { widths: ['*'], body: [[{ stack: [{ text: `Rank: ${answer.rank || 'N/A'}`, style: 'answerRank' }, { text: answer.text, style: 'answerText' }], border: [true, true, true, true], borderColor: ['#CBD5E0', '#CBD5E0', '#CBD5E0', '#CBD5E0'], fillColor: '#F7FAFC'}]] }, layout: { paddingLeft:()=>8, paddingRight:()=>8, paddingTop:()=>5, paddingBottom:()=>5, hLineWidth:()=>0, vLineWidth:()=>0 }, margin: [15, 0, 0, 10], unbreakable: true, }));
            answerBlocks.forEach(block => content.push(block));
        });
        return { pageSize: 'A4', pageMargins: [30, 25, 30, 35], content: content, styles: { mainTitle: { fontSize: 18, bold: true, color: '#2C5282', alignment: 'center', margin: [0, 0, 0, 20], textTransform: 'uppercase' }, questionNumber: { fontSize: 14, bold: true, color: '#1A202C', margin: [0, 0, 0, 5] }, questionTextContent: { fontSize: 11, color: '#2D3748', margin: [0, 0, 0, 10], alignment: 'justify', lineHeight: 1.3 }, answerRank: { fontSize: 10, bold: true, color: '#2B6CB0', margin: [0, 0, 0, 3] }, answerText: { fontSize: 9.5, color: '#4A5568', alignment: 'justify', lineHeight: 1.3 }, pageNumberStyle: { fontSize: 8, color: 'grey', margin: [0, 10, 0, 0] }}, defaultStyle: { font: 'Roboto', lineHeight: 1.2 }, footer: (currentPage, pageCount) => ({ text: `${currentPage.toString()} / ${pageCount.toString()}`, alignment: 'center', style: 'pageNumberStyle' }) };
    }, []);
    const handleDownloadPdfMake = useCallback((dataToPrint) => { /* ... as before ... */ const docDefinition = getPdfMakeDocDefinition(dataToPrint); if (docDefinition) pdfMake.createPdf(docDefinition).download('RankedReport_pdfmake.pdf'); else alert("No ranked questions to generate PDF for download."); }, [getPdfMakeDocDefinition]);
    const handlePreviewPdfMake = useCallback((dataToPrint) => { /* ... as before ... */ const docDefinition = getPdfMakeDocDefinition(dataToPrint); if (docDefinition) { pdfMake.createPdf(docDefinition).getDataUrl((dataUrl) => { setPdfMakePreviewUrl(dataUrl); setShowPdfMakePreview(true); setShowNativePdfPreview(false); }); } else alert("No ranked questions to generate PDF for preview."); }, [getPdfMakeDocDefinition]);

    useEffect(() => {
        if (!currentReportId || !authToken) {
            setCurrentReport(null);
            setSummaries([]); 
            setQuestionsData(baseQuestionsData.map(q => ({...q, answers: q.answers.map(a => ({...a, rank: null})), isRanked: false })));
            setPageError(currentReportId ? "Authentication token not found. Please login." : ""); 
            return;
        }

        const fetchAllValidationData = async () => {
            setIsLoadingData(true); setPageError(''); setSaveSuccessMessage(''); 
            try {
                const reportResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}`, { headers: { 'Authorization': `Bearer ${authToken}` } });
                if (!reportResponse.ok) throw new Error( (await reportResponse.json().catch(()=>({detail: "Report fetch failed"}))).detail || `Failed to fetch report ${currentReportId}`);
                const reportData = await reportResponse.json();
                setCurrentReport(reportData);

                let initialSummariesWithRanks = baseSummariesData.map(s => ({ ...s, rank: null }));
                const summaryRanksResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}/summary_ranks/me`, { headers: { 'Authorization': `Bearer ${authToken}` } });
                if (summaryRanksResponse.ok) {
                    const savedSummaryRanks = await summaryRanksResponse.json();
                    initialSummariesWithRanks = initialSummariesWithRanks.map(summary => { const savedRank = savedSummaryRanks.find(r => r.summary_identifier === summary.id); return savedRank ? { ...summary, rank: savedRank.rank_value } : summary; });
                } else if (summaryRanksResponse.status !== 404) { console.error("Failed to fetch summary ranks:", (await summaryRanksResponse.json().catch(()=>({detail: "Rank fetch failed"}))).detail); }
                setSummaries(initialSummariesWithRanks);

                let updatedQuestionsData = baseQuestionsData.map(q => ({ ...q, answers: q.answers.map(a => ({ ...a, rank: null })), isRanked: false }));
                const questionRanksResponse = await fetch(`${API_BASE_URL}/reports/${currentReportId}/question_ranks/me`, { headers: { 'Authorization': `Bearer ${authToken}` } });
                if (questionRanksResponse.ok) {
                    const savedQuestionRanks = await questionRanksResponse.json();
                    updatedQuestionsData = updatedQuestionsData.map(question => {
                        const newAnswers = question.answers.map(answer => { const savedRank = savedQuestionRanks.find(r => r.question_identifier === question.id && r.answer_identifier === answer.id); return savedRank ? { ...answer, rank: savedRank.rank_value } : answer; });
                        const currentAnswerRanks = newAnswers.map(a => a.rank).filter(r => r !== null);
                        const isFullyRanked = currentAnswerRanks.length === question.answers.length && new Set(currentAnswerRanks).size === question.answers.length && currentAnswerRanks.every(r => [1,2,3].includes(r)); // Assuming ranks are 1,2,3 for 3 answers
                        return { ...question, answers: newAnswers, isRanked: isFullyRanked };
                    });
                } else if (questionRanksResponse.status !== 404) { console.error("Failed to fetch question ranks:", (await questionRanksResponse.json().catch(()=>({detail: "Question rank fetch failed"}))).detail); }
                setQuestionsData(updatedQuestionsData);

            } catch (error) {
                console.error("Error fetching validation data:", error); setPageError(error.message);
                setCurrentReport(null); setSummaries([]); setQuestionsData(baseQuestionsData.map(q => ({...q, answers: q.answers.map(a => ({...a, rank: null})), isRanked: false })));
            } finally { setIsLoadingData(false); }
        };
        fetchAllValidationData();
    }, [currentReportId, authToken, API_BASE_URL]);

    const handleRankSelectNotes = (summaryId, selectedRank) => { /* ... (No change) ... */ 
        setSummaries(prevSummaries => {
            let newSummaries = prevSummaries.map(s => s.id === summaryId ? { ...s, rank: selectedRank } : (s.rank === selectedRank ? { ...s, rank: null } : s) );
            const assignedRanks = newSummaries.map(s => s.rank).filter(r => r !== null);
            const numSummariesToRank = baseSummariesData.length; 
            if (assignedRanks.length < numSummariesToRank) {
                let availableRanks = [1, 2, 3].filter(r => !assignedRanks.includes(r));
                newSummaries = newSummaries.map(s => { if (s.rank === null && availableRanks.length > 0) return { ...s, rank: availableRanks.shift() }; return s; });
            }
            return newSummaries;
        });
        setSaveSuccessMessage('');
    };

    const handleSaveRanksNotes = async () => { /* ... (No change) ... */ 
        if (!currentReportId || !currentUser) { setPageError("Cannot save ranks. No report selected or user not logged in."); return; }
        setSaveSuccessMessage(''); setPageError('');
        const rankedSummaries = summaries.filter(s => s.rank !== null);
        if (rankedSummaries.length !== baseSummariesData.length) { alert(`Please rank all ${baseSummariesData.length} summaries.`); return; }
        const uniqueRanks = new Set(rankedSummaries.map(s => s.rank));
        if (uniqueRanks.size !== baseSummariesData.length) { alert(`Ranks must be unique and cover all options (e.g., 1, 2, and 3 for ${baseSummariesData.length} summaries).`); return; }
        const ranksToSave = rankedSummaries.map(s => ({ summary_identifier: s.id, rank_value: s.rank }));
        setIsSavingSummaryRanks(true);
        try {
            const response = await fetch(`${API_BASE_URL}/reports/${currentReportId}/summary_ranks/`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}`}, body: JSON.stringify({ ranks: ranksToSave }), });
            if (!response.ok) { const errorData = await response.json().catch(() => ({detail: "Failed to parse save error response"})); throw new Error(errorData.detail || "Failed to save summary ranks."); }
            setSaveSuccessMessage("Summary Ranks saved successfully!");
        } catch (error) { console.error("Error saving summary ranks:", error); setPageError(error.message);
        } finally { setIsSavingSummaryRanks(false); }
    };

    const handleSaveQuestionRanks = async (questionId, answerRanksMapFromBlock) => {
        if (!currentReportId || !currentUser) {
            setPageError("Cannot save question ranks. No report selected or user not logged in.");
            return;
        }
        setSaveSuccessMessage(''); setPageError('');
        setQuestionIdForSaving(questionId); setIsSavingQuestionRanks(true);

        // Construct the payload of *all* currently set ranks for *all* questions
        const allQuestionRanksToSave = questionsData.reduce((acc, q) => {
            // For the question being saved, use the ranks from answerRanksMapFromBlock
            // For other questions, use the ranks already in their `q.answers` state
            const currentQuestionAnswers = (q.id === questionId) 
                ? q.answers.map(ans => ({ ...ans, rank: answerRanksMapFromBlock[ans.id] }))
                : q.answers;

            currentQuestionAnswers.forEach(ans => {
                if (ans.rank !== null && ans.rank !== undefined) {
                    acc.push({
                        question_identifier: q.id,
                        answer_identifier: ans.id,
                        rank_value: ans.rank
                    });
                }
            });
            return acc;
        }, []);
        
        try {
            const response = await fetch(`${API_BASE_URL}/reports/${currentReportId}/question_ranks/`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${authToken}`},
                body: JSON.stringify({ Youtube_ranks: allQuestionRanksToSave }),
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({detail: "Failed to parse question rank save error"}));
                throw new Error(errorData.detail || "Failed to save question ranks.");
            }
            setSaveSuccessMessage(`Question ranks for Report #${currentReportId} saved successfully!`);

            // Update local questionsData to mark questions as ranked based on successful save
            setQuestionsData(prevData => prevData.map(q => {
                const newAnswersForQ = q.answers.map(ans => {
                    const matchingSavedRank = allQuestionRanksToSave.find(
                        r => r.question_identifier === q.id && r.answer_identifier === ans.id
                    );
                    return matchingSavedRank ? { ...ans, rank: matchingSavedRank.rank_value } : { ...ans, rank: null };
                });
                const currentAnswerRanks = newAnswersForQ.map(a => a.rank).filter(r => r !== null);
                const isFullyRanked = currentAnswerRanks.length === q.answers.length && 
                                      new Set(currentAnswerRanks).size === q.answers.length &&
                                      currentAnswerRanks.every(r => [1,2,3].includes(r));
                return { ...q, answers: newAnswersForQ, isRanked: isFullyRanked };
            }));

        } catch (error) {
            console.error("Error saving question ranks:", error);
            setPageError(`Error saving question ranks: ${error.message}`);
        } finally {
            setIsSavingQuestionRanks(false);
            setQuestionIdForSaving(null);
        }
    };
    
    const toggleExpandRankedQuestion = (questionId) => { setExpandedRankedQuestionId(prevId => prevId === questionId ? null : prevId); };
    
    const renderCodesRankingContent = () => {
        const rankedQuestionsForPdf = questionsData.filter(q => q.isRanked);
        return (
            <div className="mt-4">
                {activeCodesRankingView === 'rankedQuestions' && ( // PDF buttons only for 'rankedQuestions' view
                    <div className="flex flex-wrap justify-end items-center mb-4 gap-3">
                        <button onClick={handlePrintRankedQuestionsHTML} disabled={rankedQuestionsForPdf.length === 0} className={`bg-sky-600 hover:bg-sky-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center transition-colors ${rankedQuestionsForPdf.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`} title="HTML view to PDF (react-to-print)"><PrintIcon /> Download HTML PDF</button>
                        <button onClick={() => { setShowNativePdfPreview(prev => !prev); setShowPdfMakePreview(false);}} disabled={rankedQuestionsForPdf.length === 0} className={`bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center transition-colors ${rankedQuestionsForPdf.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`} title="Preview Native PDF (@react-pdf/renderer)"><PreviewIcon />{showNativePdfPreview ? 'Hide Native Preview' : 'Preview Native PDF'}</button>
                        {rankedQuestionsForPdf.length > 0 ? (<PDFDownloadLink document={<RankedReportPDF rankedQuestionsData={rankedQuestionsForPdf} />} fileName="RankedReport_Native.pdf" className="bg-green-600 hover:bg-green-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center" title="Native PDF Download (@react-pdf/renderer)">{({ loading }) => (loading ? 'Generating...' : <><NewPDFIcon /> Download Native PDF</>)}</PDFDownloadLink>) : ( <button className="bg-gray-400 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center opacity-50 cursor-not-allowed" disabled><NewPDFIcon /> Download Native PDF</button> )}
                        <button onClick={() => { if (showPdfMakePreview) { setShowPdfMakePreview(false); setPdfMakePreviewUrl(null); } else { handlePreviewPdfMake(rankedQuestionsForPdf); }}} disabled={rankedQuestionsForPdf.length === 0} className={`bg-teal-600 hover:bg-teal-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center transition-colors ${rankedQuestionsForPdf.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`} title="Preview PDF with pdfmake"><PreviewIcon /> {showPdfMakePreview ? 'Hide pdfmake Preview' : 'Preview (pdfmake)'}</button>
                        <button onClick={() => handleDownloadPdfMake(rankedQuestionsForPdf)} disabled={rankedQuestionsForPdf.length === 0} className={`bg-purple-600 hover:bg-purple-700 text-white font-medium py-2 px-4 rounded-lg text-sm flex items-center transition-colors ${rankedQuestionsForPdf.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`} title="Generate PDF with pdfmake"><PdfMakeIcon /> Download (pdfmake)</button>
                    </div>
                )}
                {activeCodesRankingView === 'rankedQuestions' && showNativePdfPreview && rankedQuestionsForPdf.length > 0 && (<div style={{ border: '1px solid #ccc', height: '70vh', marginTop: '20px', marginBottom: '20px' }}><PDFViewer width="100%" height="100%" showToolbar={true}><RankedReportPDF rankedQuestionsData={rankedQuestionsForPdf} /></PDFViewer></div>)}
                {activeCodesRankingView === 'rankedQuestions' && showPdfMakePreview && pdfMakePreviewUrl && rankedQuestionsForPdf.length > 0 && (<div style={{ border: '1px solid #ccc', height: '70vh', marginTop: '20px', marginBottom: '20px' }}><iframe src={pdfMakePreviewUrl} width="100%" height="100%" title="PDF Preview (pdfmake)" style={{ border: 'none' }}></iframe></div>)}
                <div ref={rankedQuestionsWrapperRef} style={{ display: 'none' }}><RankedQuestionsPrintView ref={rankedQuestionsPrintRef} rankedQuestionsData={rankedQuestionsForPdf} /></div>

                {isLoadingData && <div className="text-center py-4 text-slate-600">Loading questions...</div>}
                {!isLoadingData && pageError && <div className="bg-red-100 text-red-700 p-3 rounded mb-4 text-sm">{pageError}</div>}
                {!isLoadingData && !pageError && saveSuccessMessage && activeValidationTab === 'codesRanking' && <div className="bg-green-100 text-green-700 p-3 rounded mb-4 text-sm">{saveSuccessMessage}</div>}

                {activeCodesRankingView === 'allQuestions' && (
                    <div className="mt-4 space-y-6">
                        {questionsData.map(question => (
                            <QuestionBlock key={question.id} question={question} onSaveQuestionRanks={handleSaveQuestionRanks} isRankedView={false} isSavingQuestionRanks={isSavingQuestionRanks} questionIdForSaving={questionIdForSaving}/>
                        ))}
                         {questionsData.length === 0 && !isLoadingData && !pageError && <p className="text-slate-500">No questions defined or loaded.</p>}
                    </div>
                )}
                {activeCodesRankingView === 'rankedQuestions' && (
                     questionsData.filter(q => q.isRanked).length === 0 && !isLoadingData && !pageError ? 
                     <p className="text-slate-500 p-4 bg-white rounded-lg shadow">No questions have been ranked yet for this report.</p>
                     :
                    <div className="space-y-2">
                        {questionsData.filter(q => q.isRanked).map(q => (
                            <div key={q.id}>
                                <QuestionBlock question={q} onToggleExpand={toggleExpandRankedQuestion} isListItem={true} isExpandedView={expandedRankedQuestionId === q.id} isRankedView={true} />
                                {expandedRankedQuestionId === q.id && (
                                <div className="ml-4 pl-4 border-l-2 border-sky-200 py-2">
                                    <QuestionBlock 
                                        question={q} 
                                        onSaveQuestionRanks={handleSaveQuestionRanks} // Allow re-saving from expanded ranked view
                                        isExpandedView={true} 
                                        isRankedView={true} 
                                        isSavingQuestionRanks={isSavingQuestionRanks}
                                        questionIdForSaving={questionIdForSaving}
                                    />
                                </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        );
    };
    const notesSummaryContentToRender = () => { /* ... (No change) ... */ 
        return (
            <> 
                <PatientInfoBar onSaveRanks={handleSaveRanksNotes} isSavingRanks={isSavingSummaryRanks} reportTitle={currentReport?.title} activeTab={activeValidationTab} />
                {isLoadingData && <div className="text-center py-4 text-slate-600">Loading report summaries...</div>}
                {pageError && !saveSuccessMessage && <div className="bg-red-100 border-red-400 text-red-700 p-3 rounded mb-4 text-sm">{pageError}</div>}
                {saveSuccessMessage && <div className="bg-green-100 border-green-400 text-green-700 p-3 rounded mb-4 text-sm">{saveSuccessMessage}</div>}
                {!isLoadingData && currentReportId && (
                    <div className="flex flex-col lg:flex-row gap-6">
                        <section className="lg:w-1/2 w-full space-y-4">
                            {summaries.length > 0 ? summaries.map(summary => (<SummaryCard key={summary.id} summary={summary} onRankSelect={handleRankSelectNotes} isRankDisabled={summaries.filter(s => s.rank !== null).length === baseSummariesData.length && summary.rank === null} /> )) : (!pageError && <p className="text-slate-500">No summaries defined or failed to load ranks.</p>)}
                        </section>
                        <section className="lg:w-1/2 w-full">
                            {currentReport ? <FullReportDisplay reportData={currentReport} /> : <div className="bg-white p-6 rounded-lg shadow-lg h-full flex items-center justify-center text-slate-500">Report details not loaded.</div>}
                        </section>
                    </div>
                )}
            </>
        );
    };
    const indexContentToRender = () => { /* ... (No change) ... */ 
        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"> <button onClick={() => setActiveValidationTab('notesSummary')} className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow text-center flex flex-col items-center justify-center aspect-square"><IndexNotesSummaryIcon /> <h3 className="mt-4 text-lg font-semibold text-slate-700">Notes Summary</h3><p className="text-sm text-slate-500 mt-1">Rank and validate note summaries.</p></button> <button onClick={() => setActiveValidationTab('codesRanking')} className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow text-center flex flex-col items-center justify-center aspect-square"><IndexCodeSummaryIcon /> <h3 className="mt-4 text-lg font-semibold text-slate-700">Codes Ranking</h3><p className="text-sm text-slate-500 mt-1">Rank answers for coding questions.</p></button> <button onClick={() => setActiveValidationTab('futureScope')} className="bg-white p-6 rounded-lg shadow-lg hover:shadow-xl transition-shadow text-center flex flex-col items-center justify-center aspect-square"><IndexFutureScopeIcon /> <h3 className="mt-4 text-lg font-semibold text-slate-700">Future Task</h3><p className="text-sm text-slate-500 mt-1">Placeholder for another validation type.</p></button> </div>
        );
    };

    const codesRankingSectionContent = () => { /* This renders sub-tabs and then calls renderCodesRankingContent */
        return (
            <>
                <div className="mb-4 border-b border-slate-300 flex">
                    <button onClick={() => { setActiveCodesRankingView('allQuestions'); setExpandedRankedQuestionId(null); setShowNativePdfPreview(false); setShowPdfMakePreview(false); setPdfMakePreviewUrl(null); }} className={`py-2 px-4 text-sm font-medium rounded-t-md ${(activeCodesRankingView === 'allQuestions') ? 'border-slate-300 border-l border-t border-r bg-white text-sky-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}>All Questions ({questionsData.length})</button>
                    <button onClick={() => { setActiveCodesRankingView('rankedQuestions'); setExpandedRankedQuestionId(null); setShowNativePdfPreview(false); setShowPdfMakePreview(false); setPdfMakePreviewUrl(null); }} className={`py-2 px-4 text-sm font-medium rounded-t-md ${(activeCodesRankingView === 'rankedQuestions') ? 'border-slate-300 border-l border-t border-r bg-white text-sky-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'}`}>Ranked ({questionsData.filter(q => q.isRanked).length})</button>
                </div>
                {renderCodesRankingContent()} 
            </>
        );
    };

    const currentRenderContent = () => { 
        switch (activeValidationTab) {
            case 'notesSummary': return notesSummaryContentToRender();
            case 'codesRanking': return codesRankingSectionContent();
            case 'futureScope': return <div className="text-center p-10 bg-white rounded-lg shadow-md"><FutureScopeIcon /> <p className="mt-2 text-slate-600">This section is under development for future enhancements.</p></div>; // Updated placeholder
            case 'index': default: return indexContentToRender();
        }
    };

    const reportSelectionForTesting = ( /* ... (No change) ... */ 
        <div className="my-4 p-3 bg-slate-50 border border-slate-200 rounded-md flex items-center gap-3 shadow-sm">
            <label htmlFor="reportIdSelectValidation" className="text-sm font-medium text-slate-700">Select Report to Validate:</label>
            <select 
                id="reportIdSelectValidation" 
                value={currentReportId || ""} 
                onChange={(e) => {
                    const newReportId = e.target.value ? Number(e.target.value) : null;
                    setCurrentReportId(newReportId);
                    setPageError(''); setSaveSuccessMessage(''); 
                    setSummaries([]); setCurrentReport(null); 
                    setQuestionsData(baseQuestionsData.map(q => ({...q, answers: q.answers.map(a => ({...a, rank: null})), isRanked: false })));
                }}
                className="p-2 border border-slate-300 rounded-md text-sm focus:ring-sky-500 focus:border-sky-500"
            >
                <option value="">-- Select a Report --</option>
                <option value={1}>Report 1</option>
                <option value={2}>Report 2</option>
                <option value={3}>Report 3 (Test Non-existent)</option>
            </select>
            {isLoadingData && currentReportId && <span className="ml-2 text-sm text-sky-600 animate-pulse">Loading Report {currentReportId}...</span>}
        </div>
    );

    if (authIsLoading) { return <div className="flex-1 p-6 flex items-center justify-center h-screen">Loading user information...</div>; }
    if (!currentUser) { return <div className="flex-1 p-6 flex items-center justify-center h-screen">User not authenticated. Please login.</div>; }

    return ( 
        <main className="flex-1 p-6 space-y-4 overflow-y-auto h-screen bg-slate-100">
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-semibold text-slate-900 flex items-center">
                    {activeValidationTab === 'index' && <NotesIcon />}
                    {activeValidationTab === 'index' ? <span className="ml-2">Validation Tasks</span> :
                        activeValidationTab === 'notesSummary' ? <NotesIcon /> :
                            activeValidationTab === 'codesRanking' ? <CodeSummaryIcon /> :
                                <FutureScopeIcon />
                    }
                    {activeValidationTab !== 'index' && (
                        <span className="ml-2 capitalize">
                            {activeValidationTab === 'notesSummary' ? 'Notes Summary' :
                                activeValidationTab === 'codesRanking' ? 'Codes Ranking' :
                                    'Future Task'}
                            {currentReport && (activeValidationTab === 'notesSummary' || activeValidationTab === 'codesRanking') ? ` for Report #${currentReport.id}` : ''}
                        </span>
                    )}
                </h1>
                <div className="flex items-center space-x-4">
                    {currentUser && (<span className="text-sm text-slate-600">Logged in as: <strong>{currentUser.full_name || currentUser.username}</strong></span> )}
                    {activeValidationTab !== 'index' && (
                        <button
                            onClick={() => {
                                setActiveValidationTab('index');
                                setPageError(''); setSaveSuccessMessage('');
                                setCurrentReportId(null); setCurrentReport(null); setSummaries([]);
                                setQuestionsData(baseQuestionsData.map(q => ({...q, answers: q.answers.map(a => ({...a, rank: null})), isRanked: false })));
                            }}
                            className="flex items-center text-sm text-sky-600 hover:text-sky-700 font-medium"
                        > <BackArrowIcon /> <span className="ml-1.5">Back to Validation Tasks</span>
                        </button>
                    )}
                </div>
            </div>
            {(activeValidationTab === 'index' || (activeValidationTab !== 'index' && !currentReportId && !isLoadingData)) && reportSelectionForTesting}
            {activeValidationTab !== 'index' && !currentReportId && !isLoadingData && !pageError &&
                <div className="p-4 text-center text-slate-600 bg-yellow-100 border border-yellow-300 rounded-md shadow">Please select a report using the dropdown above to start validation.</div>
            }
            {pageError && !saveSuccessMessage && activeValidationTab !== 'index' && currentReportId && !isLoadingData && (
                 <div className="bg-red-100 border-red-400 text-red-700 p-3 rounded mb-4 text-sm">{pageError}</div>
            )}
            {currentRenderContent()}
        </main>
    );
};

export default ValidationPage;