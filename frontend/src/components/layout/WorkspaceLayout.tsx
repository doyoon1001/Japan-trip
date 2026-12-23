import type { ReactNode } from 'react';

interface WorkspaceLayoutProps {
  sidebar: ReactNode;
  children: ReactNode;
  maxWidthClass?: string;
}

export function WorkspaceLayout({
  sidebar,
  children,
  maxWidthClass = 'max-w-6xl',
}: WorkspaceLayoutProps) {
  return (
    <div className="workspace-shell">
      <aside className="workspace-sidebar">{sidebar}</aside>
      <main className="workspace-main">
        <div className={`${maxWidthClass} mx-auto`}>{children}</div>
      </main>
    </div>
  );
}
