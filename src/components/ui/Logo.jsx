import { Link } from 'react-router-dom';

export default function Logo({ to = '/', size = 'md', showWordmark = true }) {
  const boxSize = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 group shrink-0">
      <span
        className={`${boxSize} rounded-xl bg-[#16865B] text-white flex items-center justify-center shadow-xs transition-transform duration-200 group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 32 32"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path
            d="M7 18.5C7 23.194 11.029 27 16 27s9-3.806 9-8.5H7Z"
            fill="#E8F5EC"
          />
          <path
            d="M11 15c0-4.97 4.03-9 9-9h4v2.5c0 4.97-4.03 9-9 9h-4V15Z"
            fill="#FFFFFF"
          />
          <path
            d="M12.5 16.5c2.2-2.8 5.2-4.6 8.5-5.6"
            stroke="#16865B"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <circle cx="24" cy="24" r="2.6" fill="#F2A65A" />
        </svg>
      </span>
      {showWordmark && (
        <span className={`${textSize} font-extrabold tracking-tight text-[#182B22]`}>
          Food<span className="text-[#16865B]">Loop</span>
        </span>
      )}
    </Link>
  );
}
