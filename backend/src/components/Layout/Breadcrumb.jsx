import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRightIcon, HomeIcon } from '@heroicons/react/24/outline';

const Breadcrumb = () => {
  const location = useLocation();
  const pathnames = location.pathname.split('/').filter((x) => x);

  return (
    <nav className="flex mb-4" aria-label="Breadcrumb">
      <ol className="flex items-center space-x-2">
        <li>
          <Link to="/" className="text-gray-400 hover:text-gray-500">
            <HomeIcon className="h-5 w-5" aria-hidden="true" />
          </Link>
        </li>
        
        {pathnames.map((name, index) => {
          const routeTo = `/${pathnames.slice(0, index + 1).join('/')}`;
          const isLast = index === pathnames.length - 1;
          
          return (
            <li key={name}>
              <div className="flex items-center">
                <ChevronRightIcon className="h-5 w-5 text-gray-400" aria-hidden="true" />
                {isLast ? (
                  <span className="ml-2 text-sm font-medium text-gray-500 capitalize">
                    {name === 'cepe' ? 'CEPE' : name === 'bepc' ? 'BEPC' : name}
                  </span>
                ) : (
                  <Link
                    to={routeTo}
                    className="ml-2 text-sm font-medium text-gray-500 hover:text-gray-700 capitalize"
                  >
                    {name === 'cepe' ? 'CEPE' : name === 'bepc' ? 'BEPC' : name}
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;