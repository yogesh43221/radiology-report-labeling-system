// src/components/Header.jsx
import React from 'react';
import { SearchIcon } from '../assets/icons';

const Header = ({ 
  searchTerm, 
  onSearchChange
 }) => {
  return (
    // REMOVED sticky top-0 z-10 from here
    <header className="flex flex-col lg:flex-row lg:gap-6 items-start bg-slate-100 py-4"> 
      <div className="lg:w-1/2 w-full"> 
        <h1 className="text-2xl font-semibold text-slate-900 pt-1.5">Radiology Full Report</h1>
      </div>

      <div className="flex flex-col items-end lg:w-1/2 w-full mt-4 lg:mt-0"> 
        <div className="relative w-full"> 
          <input
            type="search"
            id="globalSearchInput"
            name="globalSearch"
            placeholder="Search for keywords, codes, or code range"
            value={searchTerm}
            onChange={onSearchChange}
            className="pl-10 pr-4 py-2 border border-slate-300 rounded-md w-full focus:ring-2 focus:ring-sky-500 focus:border-sky-500 transition-all"
          />
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <SearchIcon />
          </div>
        </div>
        <div className="text-sm mt-1 hidden md:block self-end">
          <span className="text-pink-600 font-medium">Deleted: 4</span> <span className="text-teal-600 font-medium">Replaced: 2</span>
        </div>
      </div>
    </header>
  );
};

export default Header;