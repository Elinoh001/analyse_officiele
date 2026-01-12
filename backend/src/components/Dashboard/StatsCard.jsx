import React from 'react';

const StatsCard = ({ title, value, change, color, icon: Icon }) => {
  const colorClasses = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
    green: { bg: 'bg-green-50', text: 'text-green-600', border: 'border-green-200' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-200' },
    yellow: { bg: 'bg-yellow-50', text: 'text-yellow-600', border: 'border-yellow-200' },
  };

  const { bg, text, border } = colorClasses[color] || colorClasses.blue;

  return (
    <div className={`border rounded-xl p-6 ${bg} ${border}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="text-3xl font-bold text-gray-800 mt-2">{value}</p>
          {change && (
            <div className="flex items-center mt-2">
              <span className={`text-sm font-medium ${change.startsWith('+') ? 'text-green-600' : 'text-red-600'}`}>
                {change}
              </span>
              <span className="text-sm text-gray-500 ml-2">ce mois</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={`p-3 rounded-full ${bg.replace('50', '100')}`}>
            <Icon className={`h-6 w-6 ${text}`} />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;