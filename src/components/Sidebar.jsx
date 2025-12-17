// src/components/Sidebar.jsx
// Purpose: Renders the left navigation sidebar.
// Modification: Accepts activePage prop to highlight the correct nav item.
import React from 'react';
import { ValidationIcon, LabelingIcon, UserIcon } from '../assets/icons';

const Sidebar = ({ activePage, setActivePage }) => { 
  const navItems = [
    { name: 'Validation', icon: <ValidationIcon />, page: 'validation' },
    { name: 'Labeling', icon: <LabelingIcon />, page: 'labeling' },
    { name: 'Validated by me', icon: <UserIcon />, page: 'validatedByMe' }, 
    { name: 'Labeling by me', icon: <UserIcon />, page: 'labelingByMe' },   
  ];

  return (
    <aside className="w-60 bg-slate-50 p-4 space-y-8 flex flex-col h-screen fixed top-0 left-0 border-r border-slate-200">
      <div className="text-3xl font-bold text-slate-800 pt-2">sumtr</div>
      <nav className="flex-grow">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.name}>
              <button 
                onClick={() => setActivePage(item.page)}
                className={`flex items-center space-x-3 p-3 rounded-lg transition-colors duration-150 w-full text-left ${
                  activePage === item.page
                    ? 'text-sky-700 bg-sky-100 font-semibold border border-sky-200 shadow-sm'
                    : 'text-slate-700 hover:bg-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
};

export default Sidebar;