import { FileText } from "lucide-react"
import type { Blog } from "../../types/Blogs"
import BlogStatusBadge from "./BlogStatusBadge"
import formatDate from "../../utlis/formatDate"
import BlogCategoryBadge from "./BlogCategoryBadge"
import { getEditPageBlockedReason,getDeleteBlockedReason } from "./blogPermissions"
import ActionButton from "../ui/ActionButton"
import type { AuthUser } from "../../api/auth"
import RevisionBadge from "../revisions/RevisionBadge"
import TableScroll from "../ui/TableScroll"

interface BlogSelection {
    selectedIds : Set<string>;
    onToggle : (id:string) => void;
    onTogglePage : (ids:string[],checked:boolean) => void;
}

interface BlogTableProps{
    blogs : Blog[];
    user: AuthUser | null;
    isAdmin : boolean;
    isFetching ? : boolean;
    selection? : BlogSelection | null;
    onView : (blog:Blog) => void;
    onEdit : (blog:Blog) => void;
    onDelete : (blog:Blog) => void;
}

const thClass = "px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-500"
const tdClass = "px-4 py-3 align-middle"
const actionBaseClass = "rounded-lg px-3 py-1.5 text-sm font-medium transition capitalize"
const actionDisabledClass = "cursor-not-allowed bg-gray-100 text-gray-400"


const BlogTable = ({blogs,isAdmin,isFetching=false,selection=null,onView,onEdit,onDelete,user}:BlogTableProps) => {
    const pageIds = blogs.map((blog)=>blog.id);
    const selectedOnPage = selection ? pageIds.filter((id)=>selection.selectedIds.has(id)).length : 0;
    const allOnPageSelected = pageIds.length > 0 && selectedOnPage === pageIds.length;

  return (
    <TableScroll dimmed={isFetching}>
        <table className="w-full min-w-[760px] text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                    {selection && (
                        <th scope="col" className={`${thClass} w-10`}>
                            <input
                                type="checkbox"
                                aria-label="Select all blogs on this page"
                                checked={allOnPageSelected}
                                ref={(el)=>{ if (el) el.indeterminate = selectedOnPage > 0 && !allOnPageSelected; }}
                                onChange={(e)=>selection.onTogglePage(pageIds, e.target.checked)}
                                className="size-4 cursor-pointer accent-gray-900"
                            />
                        </th>
                    )}

                
                <th scope="col" className={`${thClass} text-left capitalize`}>blog</th>
                
                <th scope="col" className={`${thClass} text-left capitalize`}>category</th>
                {isAdmin && (
                    <th scope="col" className={`${thClass} text-left capitalize`}>contributor</th>
                )}
                <th scope="col" className={`${thClass} text-left capitalize`}>status</th>
                <th scope="col" className={`${thClass} text-left capitalize`}>created</th>
                {!selection && (
                        <th scope="col" className={`${thClass} text-left capitalize`}>actions</th>
                )}
                </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
                {blogs.map((blog)=>(
                    <tr key={blog.id} className="transition hover:bg-gray-50">
                        {/* blog : thumbnail + title + excerpt */}
                        {selection && (
                                    <td className={`${tdClass} w-10`}>
                                        <input
                                            type="checkbox"
                                            aria-label={`Select ${blog.title}`}
                                            checked={selection.selectedIds.has(blog.id)}
                                            onChange={()=>selection.onToggle(blog.id)}
                                            className="size-4 cursor-pointer accent-gray-900"
                                        />
                                    </td>
                                )}
                                                {/* blog: thumbnail + title + excerpt */}
                                        <td className={tdClass}>
                                            <div className="flex items-center gap-3">
                                                {blog.cover_image_detail?.thumbnail_url ? (
                                                    <img
                                                        src={blog.cover_image_detail.thumbnail_url}
                                                        alt=""
                                                        loading="lazy"
                                                        className="size-14 shrink-0 rounded-lg bg-gray-100 object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-400">
                                                        <FileText size={20} />
                                                    </div>
                                                )}

                                                <div className="min-w-0 max-w-sm">
                                                    <p className="line-clamp-1 font-medium text-gray-900">{blog.title}</p>
                                                    {blog.excerpt && (
                                                        <p className="mt-0.5 hidden line-clamp-1 text-xs text-gray-500 lg:block">
                                                            {blog.excerpt}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>
                                        </td>

                       

                        {/* category */}

                        <td className={tdClass}>
                            <BlogCategoryBadge category={blog.category_detail} />
                        </td>

                        {/* contributor (admin only) */}

                        {isAdmin && (
                            <td className={tdClass}>
                                <span className="whitespace-nowrap capitalize text-gray-700">
                                    {blog.contributor_name}
                                </span>
                            </td>
                        )}

                        {/* status */}

                        <td className={tdClass}>
                            <div className="flex flex-col items-start gap-1">
                                <BlogStatusBadge status={blog.status}  />
                                <RevisionBadge revision={blog.open_revision} />
                            </div>
                        </td>

                        {/* created */}

                        <td className={tdClass}>
                            <time dateTime={blog.created_at} className="whitespace-nowrap text-gray-600">
                                {formatDate(blog.created_at)}
                            </time>
                        </td>

                        {/* actions */}
                        {!selection && (
                            <td className={`${tdClass} text-right`}>

                            <div className="flex items-center justify-start gap-2">
                                <ActionButton
                                    onClick={()=>onView(blog)}
                                    className={actionBaseClass}
                                    enabledClassName="bg-gray-800 text-white hover:bg-gray-900"
                                    disabledClassName={actionDisabledClass}
                                >
                                    View
                                </ActionButton>

                                <ActionButton
                                 onClick={()=>onEdit(blog)}
                                 disabledReason={getEditPageBlockedReason(blog,user)}
                                  className={actionBaseClass}
                                    enabledClassName="bg-blue-600 text-white hover:bg-blue-900"
                                    disabledClassName={actionDisabledClass}
                                 >
                                    edit
                                </ActionButton>

                                 <ActionButton
                                    onClick={()=>onDelete(blog)}
                                    disabledReason={getDeleteBlockedReason(blog,user)}
                                    className={actionBaseClass}
                                    enabledClassName="bg-red-600 text-white hover:bg-red-700"
                                    disabledClassName={actionDisabledClass}
                                >
                                    Delete
                                </ActionButton>
                            </div>
                        </td>
                        )}
                    </tr>
                ))}
            </tbody>
            
        </table>
      
    </TableScroll>
  )
}

export default BlogTable
