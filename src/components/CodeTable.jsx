// src/components/CodeTable.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react'; 
import { PlusIcon, DotsVerticalIcon, SaveIcon, CancelIcon, EditIcon, DeleteIcon } from '../assets/icons'; 

const CodeTable = ({ 
    headers, 
    data, 
    searchTerm, 
    onSaveRow, 
    onDeleteRow, 
    tableType, 
    lastSelectedReportText, 
    onPrimeTableForAdd, 
    primedTableType,
    onSetTextToHighlight 
}) => {
  const [editingRowData, setEditingRowData] = useState(null); 
  const [editingRowId, setEditingRowId] = useState(null);
  const [activeActionMenuRowId, setActiveActionMenuRowId] = useState(null); 
  // Removed isAddingViaPlus as a separate state, infer from editingRowData?.isNew
  // This simplifies some effects. Its original purpose might need to be re-evaluated
  // if it was controlling behavior beyond just identifying a new row being edited.

  const menuRef = useRef(null); 

  // Effect for clicking outside the action menu to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setActiveActionMenuRowId(null); 
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []); // menuRef is stable, so empty array or [menuRef] is fine.

  // Effect to auto-fill description for a newly added row IF this table is primed
  // This runs when lastSelectedReportText changes and a new row is being edited in THIS table.
  useEffect(() => {
    if (editingRowData?.isNew && editingRowId === editingRowData.id && primedTableType === tableType && lastSelectedReportText) {
      // Only update if the description is different to prevent potential loops if not careful
      if (editingRowData.description !== lastSelectedReportText) {
        setEditingRowData(prev => ({ ...prev, description: lastSelectedReportText }));
      }
    }
  }, [lastSelectedReportText, editingRowData, editingRowId, primedTableType, tableType]);


  // Memoized handleCancelEdit
  const handleCancelEdit = useCallback(() => {
    // If the row being cancelled was a "new" row that was never saved,
    // and was primed by this table, tell parent to unprime.
    // Also, call onDeleteRow for 'new-' IDs if they are added to 'data' optimistically.
    // The original onDeleteRow call in handleCancelEdit was a bit unclear for 'new-' items.
    // For simplicity now, just reset editing state.
    // If 'new-' rows are added to 'data' prop directly, then onDeleteRow(tableType, editingRowData.id) might be needed.
    
    if (editingRowData?.isNew && editingRowId === editingRowData.id) {
        // If this specific table was primed for this new row, unprime it.
        // This assumes onPrimeTableForAdd(null) is the way to unprime.
        if (primedTableType === tableType) {
            onPrimeTableForAdd(null);
        }
        // If new rows are added to the main `data` array optimistically, you might call onDeleteRow
        // onDeleteRow(tableType, editingRowData.id); 
    }
    setEditingRowId(null);
    setEditingRowData(null);
  }, [editingRowData, editingRowId, primedTableType, tableType, onPrimeTableForAdd]); // Added dependencies


  // Effect to cancel editing if this table is no longer the primed one for adding
  useEffect(() => {
    // If there's a new row being edited in this table, but another table got primed
    if (editingRowData?.isNew && primedTableType !== null && primedTableType !== tableType) {
        handleCancelEdit();
    }
  }, [primedTableType, tableType, editingRowData, handleCancelEdit]);


  const handleInputChange = (e, fieldKey) => {
    if (editingRowData) {
      setEditingRowData({ ...editingRowData, [fieldKey]: e.target.value });
    }
  };

  const handlePlusButtonClick = () => {
    if (editingRowId) return; // Don't allow adding if already editing/adding
    
    setActiveActionMenuRowId(null);
    onPrimeTableForAdd(tableType); // Signal to parent that this table is ready for text

    const newRowTemplate = headers.reduce((acc, header) => {
      // Default values for new rows
      acc[header.key] = header.key === 'description' ? (lastSelectedReportText || '') : // Use current selected text or empty
                        header.key === 'score' ? '0%' : ''; // Default other fields
      return acc;
    }, {});
    
    const newId = `new-${tableType}-${Date.now()}`; // Temporary ID for new rows
    setEditingRowData({ ...newRowTemplate, id: newId, isNew: true, code_value: '', modifier: '' /* Initialize all expected fields */ });
    setEditingRowId(newId); 
  };

  const startEditingExistingRow = (row) => {
    setActiveActionMenuRowId(null); 
    onPrimeTableForAdd(null); // Clear any priming state from parent
    setEditingRowId(row.id);
    // Ensure all fields expected by renderCellContent/handleInputChange are present
    const rowDataToEdit = { ...row };
    headers.forEach(header => {
        if (!(header.key in rowDataToEdit)) {
            rowDataToEdit[header.key] = ''; // Initialize missing fields to empty string
        }
    });
    setEditingRowData({ ...rowDataToEdit, isNew: false }); 
  };
  
  const handleSave = () => {
    if (editingRowData) {
      onSaveRow(tableType, editingRowData); 
      setEditingRowId(null);
      setEditingRowData(null);
      onPrimeTableForAdd(null); // Unprime after saving
    }
  };

  const handleDelete = (rowId) => {
    onDeleteRow(tableType, rowId); // Pass the actual ID (numeric or string)
    setActiveActionMenuRowId(null); 
    if (editingRowId === rowId) { // If the row being deleted was also being edited
      handleCancelEdit(); // Reset editing state
    }
  };

  const toggleActionMenu = (rowId) => {
    if (editingRowId) return; 
    setActiveActionMenuRowId(activeActionMenuRowId === rowId ? null : rowId);
  };

  const filteredData = (data || []).filter(row => { // Ensure data is an array
    if (!searchTerm) return true;
    if (row && typeof row === 'object') {
        // Ensure all keys from headers exist on the row for safe access, or handle missing keys
        return headers.some(header => 
            String(row[header.key] || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
    }
    return false;
  });

  const getScoreColor = (score) => {
    const numericScore = parseInt(score);
    if (numericScore >= 85) return 'text-sky-600';
    if (numericScore >= 75) return 'text-teal-600';
    if (numericScore >= 70) return 'text-amber-600';
    return 'text-orange-600';
  };

  const renderCellContent = (row, header) => {
    const currentEditingRow = editingRowId === row.id ? editingRowData : row;
    if (editingRowId === row.id) { 
      const inputId = `${tableType}-edit-${row.id}-${header.key}`;
      return (
        <input
          type="text"
          id={inputId}
          name={inputId}
          value={editingRowData?.[header.key] || ''} // Use editingRowData directly
          onChange={(e) => handleInputChange(e, header.key)}
          className="w-full px-2 py-1 border border-sky-300 rounded bg-white focus:ring-1 focus:ring-sky-500 focus:border-sky-500 text-sm text-slate-700"
          placeholder={header.label}
        />
      );
    }
    // Ensure row[header.key] exists to avoid undefined in cells
    return String(currentEditingRow[header.key] === null || currentEditingRow[header.key] === undefined ? '' : currentEditingRow[header.key]);
  };

  // Prepare data for rendering, ensuring new editing row is at the top if present
  const displayData = editingRowData?.isNew && editingRowId === editingRowData.id 
    ? [editingRowData, ...filteredData.filter(r => r.id !== editingRowId)] 
    : filteredData;


  return (
    <div className="bg-white rounded-xl shadow-lg"> 
      <table className="w-full text-sm text-left data-table">
        <thead className="text-xs text-white uppercase bg-slate-900 rounded-t-xl"> 
          <tr>
            {headers.map((header) => (
              <th key={header.key} scope="col" 
                  className={`px-4 py-3 font-semibold border-r border-slate-700 ${header.className || ''}`}>
                {header.label}
              </th>
            ))}
            <th scope="col" className="px-4 py-3 w-12 text-center"> 
              <button 
                onClick={handlePlusButtonClick} 
                className="text-sky-400 hover:text-sky-300 p-1 rounded-full hover:bg-slate-700 transition-colors"
                aria-label={`Add new row to ${tableType || 'table'}`}
                disabled={!!editingRowId} // Disable if any row is being edited
              >
                <PlusIcon />
              </button>
            </th>
          </tr>
        </thead>
        <tbody>
          {/* Render the new row being added if it exists */}
          {editingRowData?.isNew && editingRowId === editingRowData.id && (
            <tr className="bg-sky-50 border-b border-slate-200">
              {headers.map((header) => (
                <td key={`${editingRowData.id}-${header.key}`} className={`px-2 py-1 border-r border-slate-200`}>
                  {/* For a new row, always render input fields from editingRowData */}
                  <input
                    type="text"
                    id={`${tableType}-edit-${editingRowData.id}-${header.key}`}
                    name={`${tableType}-edit-${editingRowData.id}-${header.key}`}
                    value={editingRowData[header.key] || ''}
                    onChange={(e) => handleInputChange(e, header.key)}
                    className="w-full px-2 py-1 border border-sky-300 rounded bg-white focus:ring-1 focus:ring-sky-500 focus:border-sky-500 text-sm text-slate-700"
                    placeholder={header.label}
                  />
                </td>
              ))}
              <td className="px-2 py-1 text-center align-middle"> 
                <div className="flex justify-center items-center space-x-1 h-full">
                    <button onClick={handleSave} className="p-1 text-green-500 hover:text-green-600 rounded-full hover:bg-green-100"><SaveIcon /></button>
                    <button onClick={handleCancelEdit} className="p-1 text-red-500 hover:text-red-600 rounded-full hover:bg-red-100"><CancelIcon /></button>
                </div>
              </td>
            </tr>
          )}

          {/* Render existing/filtered data */}
          {displayData.map((row, rowIndex) => {
            // Skip rendering the new row again if it was handled above
            if (editingRowData?.isNew && row.id === editingRowData.id) return null;

            return (
              <tr 
                key={row.id || `row-${tableType}-${rowIndex}`} // Fallback key if row.id is not yet available
                onClick={() => {
                  if (!editingRowId && typeof row.description === 'string' && row.description) { 
                    onSetTextToHighlight(row.description);
                  }
                }}
                className={`bg-white hover:bg-slate-50 transition-colors cursor-pointer ${rowIndex < displayData.length -1 || editingRowId === row.id ? 'border-b border-slate-200' : ''} ${editingRowId === row.id ? 'bg-sky-50' : ''}`}
              >
                {headers.map((header) => ( 
                  <td key={`${row.id}-${header.key}`} 
                      className={`px-4 py-3 ${header.key === 'score' ? `${getScoreColor(row[header.key])} font-semibold` : (header.key === 'code_value' || header.key === 'modifier') ? 'font-medium' + (header.key === 'modifier' ? ' text-center' : '') : 'text-slate-700'} border-r border-slate-200`}>
                    {renderCellContent(row, header)}
                  </td>
                ))}
                <td className="px-4 py-3 text-center text-slate-500 cursor-pointer align-middle relative">
                  {editingRowId === row.id ? (
                     <div className="flex justify-center items-center space-x-1 h-full">
                       <button onClick={handleSave} className="p-1 text-green-500 hover:text-green-600 rounded-full hover:bg-green-100"><SaveIcon /></button>
                       <button onClick={handleCancelEdit} className="p-1 text-red-500 hover:text-red-600 rounded-full hover:bg-red-100"><CancelIcon /></button>
                     </div>
                  ) : (
                    <>
                      <button onClick={(e) => { e.stopPropagation(); toggleActionMenu(row.id);}} disabled={!!editingRowId}> 
                        <DotsVerticalIcon />
                      </button>
                      {activeActionMenuRowId === row.id && (
                        <div ref={menuRef} className="absolute right-full mr-1 bottom-0 mb-0 md:bottom-auto md:mb-0 md:mt-2 w-32 bg-white border border-slate-200 rounded-md shadow-lg z-20 py-1"> 
                          <button onClick={(e) => { e.stopPropagation(); startEditingExistingRow(row);}} className="w-full text-left px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 flex items-center"><EditIcon /> Edit</button>
                          <button onClick={(e) => { e.stopPropagation(); handleDelete(row.id);}} className="w-full text-left px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 flex items-center"><DeleteIcon /> Delete</button>
                        </div>
                      )}
                    </>
                  )}
                </td>
              </tr>
            );
          })}
            {displayData.length === 0 && !(editingRowData?.isNew && editingRowId === editingRowData.id) && ( 
            <tr>
              <td colSpan={headers.length + 1} className="text-center py-4 text-slate-500 italic">
                No matching codes found.
              </td>
            </tr>
            )}
        </tbody>
      </table>
    </div>
  );
};

export default CodeTable;