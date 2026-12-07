import type { ReactNode } from 'react'

interface TableScrollProps {
    children : ReactNode;
    dimmed? : boolean;   // while refreshing
}

// A wide table that scrolls sideways inside its own box on small screens,
// instead of stretching the page.
const TableScroll = ({ children, dimmed = false }: TableScrollProps) => (
    <div className={`relative w-full max-w-full overflow-x-auto overscroll-x-contain rounded-xl border border-gray-200 bg-white shadow-sm transition-opacity ${dimmed ? 'opacity-60' : ''}`}>
        {children}
    </div>
)

export default TableScroll