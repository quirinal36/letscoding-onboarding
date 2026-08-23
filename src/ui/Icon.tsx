import type { SVGProps } from 'react';

export type IconName =
  | 'add'
  | 'bench'
  | 'cube'
  | 'delete'
  | 'duplicate'
  | 'export'
  | 'focus'
  | 'grid'
  | 'import'
  | 'lamp'
  | 'layers'
  | 'leaf'
  | 'move'
  | 'path'
  | 'play'
  | 'redo'
  | 'reset'
  | 'rotate'
  | 'save'
  | 'settings'
  | 'stop'
  | 'tree'
  | 'undo';

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

const paths: Record<IconName, React.ReactNode> = {
  add: <path d="M12 5v14M5 12h14" />,
  bench: <path d="M5 11h14v5H5zM7 16v3m10-3v3M6 7h12v4H6z" />,
  cube: <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  delete: <path d="M4 7h16M9 7V4h6v3m-9 0 1 14h10l1-14M10 11v6m4-6v6" />,
  duplicate: <path d="M8 8h11v11H8zM5 16H4V5h11v1" />,
  export: <path d="M12 3v12m0-12 4 4m-4-4L8 7M5 13v8h14v-8" />,
  focus: <path d="M8 4H4v4m12-4h4v4M8 20H4v-4m12 4h4v-4M9 9h6v6H9z" />,
  grid: <path d="M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z" />,
  import: <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 13v8h14v-8" />,
  lamp: <path d="M9 8h6l2 5H7zM12 13v8M9 21h6M10 3h4l1 5H9z" />,
  layers: <path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5m-18 4 9 5 9-5" />,
  leaf: <path d="M20 4C10 4 5 8 5 14c0 3 2 5 5 5 6 0 10-6 10-15ZM5 20c2-6 6-9 11-12" />,
  move: (
    <path d="M12 2v20m0-20-3 3m3-3 3 3M2 12h20m-20 0 3-3m-3 3 3 3m17-3-3-3m3 3-3 3m-7 7-3-3m3 3 3-3" />
  ),
  path: <path d="M7 21c6-3 1-8 7-11 3-2 3-4 3-7M4 20c6-4 0-9 7-13 2-1 2-3 2-4" />,
  play: <path d="m9 5 10 7-10 7z" />,
  redo: <path d="M19 7h-8a6 6 0 0 0-6 6 6 6 0 0 0 6 6h3m5-12-4-4m4 4-4 4" />,
  reset: <path d="M4 4v6h6M5 9a8 8 0 1 1 1 8" />,
  rotate: <path d="M20 12a8 8 0 1 1-2-5m2-3v6h-6" />,
  save: <path d="M5 3h12l3 3v15H4V3zm3 0v6h8V3M8 21v-7h8v7" />,
  settings: (
    <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" />
  ),
  stop: <path d="M6 6h12v12H6z" />,
  tree: (
    <path d="M12 3c-3 0-5 2-5 5a4 4 0 0 0-2 4c0 3 2 5 5 5h4c3 0 5-2 5-5a4 4 0 0 0-2-4c0-3-2-5-5-5Zm0 14v4" />
  ),
  undo: <path d="M5 7h8a6 6 0 0 1 6 6 6 6 0 0 1-6 6h-3M5 7l4-4M5 7l4 4" />,
};

export function Icon({ name, size = 20, ...props }: IconProps) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
