// src/components/ReportTextSection.jsx 
// Purpose: Displays report text and handles text selection and comments.
// Added id="commentInput" to the comment input field.
import React, { useState, useMemo } from 'react'; 
import { ChevronDownIcon, ChevronUpIcon } from '../assets/icons'; 

const ReportTextSection = ({ onTextSelect, textToHighlightInReport }) => { 
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [commentsVisible, setCommentsVisible] = useState(false);

  const handleAddComment = (event) => {
    if (event.key === 'Enter' && newComment.trim() !== '') {
      const now = new Date();
      setComments([ 
        {
          text: newComment.trim(),
          date: now.toLocaleDateString() + ' ' + now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...comments 
      ]);
      setNewComment('');
      if (!commentsVisible && comments.length === 0) { 
        setCommentsVisible(true);
      }
    }
  };

  const toggleCommentsDisplay = () => {
    setCommentsVisible(!commentsVisible);
  };

  const handleMouseUp = () => {
    const selectedText = window.getSelection().toString().trim();
    onTextSelect(selectedText); 
  };

  const getHighlightedContent = (text, highlight) => {
    if (!highlight || !text) {
      return text;
    }
    const escapedHighlight = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = text.split(new RegExp(`(${escapedHighlight})`, 'gi'));
    return (
      <>
        {parts.map((part, index) =>
          part.toLowerCase() === highlight.toLowerCase() ? (
            <mark key={index} className="bg-yellow-300 px-0.5 rounded">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };
  
  const reportStructure = useMemo(() => ([
    { type: 'heading', level: 3, text: "EXAMINATION:", contentKey: 'examination' },
    { type: 'paragraph', text: "MRI Cervical Spine", contentKey: 'examination' },
    { type: 'heading', level: 3, text: "INDICATIONS:", contentKey: 'indications' },
    { type: 'paragraph', text: "This patient has neck pain, radiating to the arms, and there is the possibility of disc herniation causing radiculopathy.", contentKey: 'indications' },
    { type: 'heading', level: 3, text: "TECHNIQUE:", contentKey: 'technique' },
    { type: 'paragraph', text: "T-spine is submitted with standard protocol sagittal and axial T1, T2, and/or gradient echo sequences.", contentKey: 'technique' },
    { type: 'heading', level: 3, text: "FINDINGS:", contentKey: 'findings' },
    { type: 'paragraph', text: "The cervical cord appears normal in its size and signal characteristics. The C2-3 and C3-4 discs are degenerated. There is some mild bulging of the C3-4 disc. Neither level demonstrates central or neural foraminal narrowing. There has been prior fusion from C4 through C7 in good alignment and position. An anterior screw and plate device is present. At C4-5 and C5-6 there is no recurrent central or neural foraminal narrowing. At C6-7 there is mild bilateral bony neural foraminal narrowing without central canal compromise. The C7-T1 level appears unremarkable.", contentKey: 'findings' },
    { type: 'heading', level: 3, text: "IMPRESSION:", contentKey: 'impressionHeader' },
    { type: 'ordered-list-item', text: "Mild bulging of the C3-4 disc.", contentKey: 'impressionItem1' },
    { type: 'ordered-list-item', text: "Prior fusion from C4 through C7 in good alignment and position.", contentKey: 'impressionItem2' },
    { type: 'ordered-list-item', text: "Anterior screw and plate device is present. Mild recurrent bilateral bony neural foraminal narrowing at C6-7.", contentKey: 'impressionItem3' }
  ]), []);


  return (
    <section className="space-y-3 bg-white p-6 rounded-lg shadow-lg"> 
      <h2 className="text-lg font-semibold text-slate-800 border-b pb-2 mb-3">MRI Cervical Spine</h2>
      
      <div onMouseUp={handleMouseUp} className="select-text"> 
        {reportStructure.map((item, index) => {
          const key = `${item.contentKey}-${index}`;
          if (item.type === 'heading') {
            return (
              <div key={key}> 
                <h3 className="font-semibold text-slate-700 mb-1">
                  {getHighlightedContent(item.text, textToHighlightInReport)}
                </h3>
              </div>
            );
          }
          if (item.type === 'paragraph') {
            return (
              <p key={key} className="text-slate-600 leading-relaxed">
                {getHighlightedContent(item.text, textToHighlightInReport)}
              </p>
            );
          }
          return null; 
        })}
        <div>
            <ol className="list-decimal list-inside text-slate-600 leading-relaxed space-y-1">
                {reportStructure.filter(item => item.type === 'ordered-list-item' && item.contentKey.startsWith('impressionItem')).map((item, index) => (
                    <li key={`${item.contentKey}-${index}`}>{getHighlightedContent(item.text, textToHighlightInReport)}</li>
                ))}
            </ol>
        </div>
      </div>

      <div className="mt-6 border-t border-slate-200 pt-4">
        <div className="flex items-center gap-4 mb-4">
          <input
            type="text"
            id="commentInput" // Added ID
            name="commentInput" // Added name attribute
            placeholder="Add a comment..."
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyPress={handleAddComment}
            className="flex-grow bg-gray-700 text-white rounded-md py-3 px-4 placeholder-gray-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 outline-none"
          />
          <button
            id="showCommentsBtn"
            onClick={toggleCommentsDisplay}
            className="flex items-center justify-center px-4 py-2 bg-slate-200 text-slate-700 rounded-md hover:bg-slate-300 transition-colors text-sm font-medium"
          >
            <span>{commentsVisible ? 'Hide Comments' : 'Show Comments'}</span>
            <span className="ml-2 bg-sky-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {comments.length}
            </span>
            {commentsVisible ? <ChevronUpIcon /> : <ChevronDownIcon />}
          </button>
        </div>
        {commentsVisible && (
          <div id="commentsList" className="space-y-3 max-h-60 overflow-y-auto border-t border-slate-200 pt-4">
            {comments.length === 0 ? (
              <p className="text-slate-500 italic">No comments yet.</p>
            ) : (
              comments.map((comment, index) => (
                <div key={index} className="p-3 bg-slate-50 rounded-md border border-slate-200 text-sm">
                  <p className="text-slate-700">{comment.text}</p>
                  <p className="text-xs text-slate-400 mt-1">{comment.date}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default ReportTextSection;