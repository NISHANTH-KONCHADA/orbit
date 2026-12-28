import { getInitials } from '../../utils/helpers';

const sizeMap = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-7 h-7 text-[11px]',
  md: 'w-8 h-8 text-xs',
  lg: 'w-10 h-10 text-sm',
  xl: 'w-14 h-14 text-lg',
};

const Avatar = ({ name = '', src, color = '#F97316', size = 'md', className = '', title }) => {
  const sizeClass = sizeMap[size] || sizeMap.md;

  if (src) {
    return (
      <img
        src={src}
        alt={name}
        title={title || name}
        className={`${sizeClass} rounded-full object-cover shrink-0 ${className}`}
      />
    );
  }

  return (
    <div
      title={title || name}
      className={`${sizeClass} rounded-full flex items-center justify-center font-medium text-white shrink-0 select-none ${className}`}
      style={{ backgroundColor: color }}
    >
      {getInitials(name)}
    </div>
  );
};

export const AvatarGroup = ({ users = [], max = 3, size = 'sm' }) => {
  const visible = users.slice(0, max);
  const rest = users.length - max;

  return (
    <div className="flex -space-x-1.5">
      {visible.map((u, i) => (
        <Avatar
          key={u._id || i}
          name={u.name}
          color={u.avatarColor}
          size={size}
          className="ring-2 ring-white dark:ring-[#141417]"
        />
      ))}
      {rest > 0 && (
        <div
          className={`${sizeMap[size]} rounded-full bg-zinc-200 dark:bg-zinc-700 flex items-center
                      justify-center text-[11px] font-medium text-zinc-700 dark:text-zinc-200
                      ring-2 ring-white dark:ring-[#141417]`}
        >
          +{rest}
        </div>
      )}
    </div>
  );
};

export default Avatar;
