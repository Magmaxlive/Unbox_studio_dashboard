import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import HistoryTimeline from './HistoryTimeline'
import type { CommentTarget } from '../../types/Comments'

// The approval history on an edit page, collapsed until opened (fetched then).
const HistorySection = ({ target, title = 'History', currentUserId }:{
    target : CommentTarget;
    title? : string;
    currentUserId : string | undefined;
}) => {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <section className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
            <button
                type="button"
                onClick={()=>setIsOpen((open)=>!open)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer items-center justify-between text-left"
            >
                <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
                <ChevronDown size={16} className={`text-gray-400 transition ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="mt-3 max-h-96 overflow-y-auto pr-1">
                    <HistoryTimeline target={target} currentUserId={currentUserId} />
                </div>
            )}
        </section>
    )
}

export default HistorySection
