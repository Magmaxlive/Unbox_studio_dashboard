import type { User,UserAction,UserStatusTab } from "../../types/Users";
import ActionButton from "../ui/ActionButton";
import formatDate from "../../utlis/formatDate";
import UserRoleBadge from "./UserRoleBadge";
import { formatWaiting } from "../../utlis/formatWaiting";

interface UserTableProps {
    users : User[];
    tab : UserStatusTab;
    currentUserId : string | undefined ;
    isFetching?: boolean;
    busyId : string | null ;   // the row whose action is running
    onAction : (user:User, action:UserAction) => void;
}

const thClass = "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
const tdClass = "px-4 py-3 align-middle"
const actionBaseClass = "rounded-lg px-3 py-1.5 text-sm font-medium transition whitespace-nowrap"
const actionDisabledClass = "cursor-not-allowed bg-gray-100 text-gray-400"

// Mirrors services._require_manageable (same messages)
function manageBlockedReason(user:User, currentUserId:string | undefined, verb:string) : string | null {
    if (user.id === currentUserId) return `You can't ${verb} your own account.`;
    if (user.is_super_admin) return 'Super admin accounts are managed in Django admin.';
    return null;
}

function deleteBlockedReason(user:User, currentUserId:string | undefined) : string | null {
    const blocked = manageBlockedReason(user, currentUserId, 'delete');
    if (blocked) return blocked;
    if (user.blog_count + user.video_count + user.upload_count > 0) return 'This account has content. Deactivate it instead.';
    return null;
}

const plural = (count:number, word:string) => `${count} ${word}${count === 1 ? '' : 's'}`;

const UsersTable = ({users,isFetching = false,tab,currentUserId,busyId,onAction}:UserTableProps) => {
    const isPending = tab === 'pending';

  return (
    <div className={`overflow-x-auto rounded-xl border border-gray-200 bg-white shadow-sm transition-opacity ${isFetching ? 'opacity-60':''}`}>
        <table className="w-full min-w-[820px] text-sm">
            <thead className="border-b border-gray-200 bg-gray-50">
                <tr>
                    <th scope="col" className={thClass}>{isPending ? 'applicant' : 'user'}</th>

                    {isPending ? (
                        <>
                            <th scope="col" className={thClass}>about</th>
                            <th scope="col" className={thClass}>applied</th>
                        </>
                    ) : (
                        <>
                            <th scope="col" className={thClass}>role</th>
                            <th scope="col" className={thClass}>content</th>
                            <th scope="col" className={thClass}>joined</th>
                            <th scope="col" className={thClass}>last login</th>
                        </>
                    )}
                    
                    <th scope="col" className={thClass}>actions</th>
                </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
                {users.map((user)=>{
                    const busy = busyId === user.id;
                    const busyReason = busy ? 'Please wait..' : busyId ? 'Another action is running' : null;

                    return (
                        <tr key={user.id} className="align-top transition hover:bg-gray-50">
                            {/* name + email */}
                            <td className={tdClass}>
                                <p className="font-medium capitalize text-gray-900">{user.name}</p>
                                <p className="text-xs text-gray-500">{user.email}</p>
                                {!isPending && !user.has_password && (
                                    <span className="mt-1 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">
                                        Invited · hasn't set a password yet
                                    </span>
                                )}
                            </td>

                            {isPending ? (
                                <>
                                    <td className={`${tdClass} max-w-md`}>
                                        {user.about ? (
                                            <p className="line-clamp-3 whitespace-pre-wrap text-gray-700" title={user.about}>{user.about}</p>
                                        ) : (
                                            <span className="text-gray-400">Nothing added</span>
                                        )}
                                    </td>
                                    <td className={tdClass}>
                                        <time dateTime={user.date_joined} className="whitespace-nowrap text-gray-600" title={new Date(user.date_joined).toLocaleString()}>
                                            {formatWaiting(user.date_joined)} ago
                                        </time>
                                    </td>
                                </>
                            ) : (
                                <>
                                    <td className={tdClass}><UserRoleBadge role={user.role} />                                 {user.is_super_admin && (
                                    <span className="ml-2 rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">Super admin</span>
                                )}</td>
                                    <td className={`${tdClass} whitespace-nowrap text-gray-600`}>
                                        {plural(user.blog_count, 'blog')} · {plural(user.video_count, 'video')}
                                    </td>
                                    <td className={`${tdClass} whitespace-nowrap text-gray-600`}>{formatDate(user.date_joined)}</td>
                                    <td className={`${tdClass} whitespace-nowrap text-gray-600`}>
                                        {user.last_login ? formatDate(user.last_login) : <span className="text-gray-400">Never</span>}
                                    </td>
                                </>
                            )}

                            {/* actions */}
                            <td className={tdClass}>
                                <div className="flex flex-wrap items-center gap-2">
                                    {isPending && (
                                        <>
                                            <ActionButton
                                                onClick={()=>onAction(user, 'approve')}
                                                disabledReason={busyReason}
                                                className={actionBaseClass}
                                                enabledClassName="bg-green-600 text-white hover:bg-green-700"
                                                disabledClassName={actionDisabledClass}
                                            >
                                                {busy ? 'Working…' : 'Approve'}
                                            </ActionButton>
                                            <ActionButton
                                                onClick={()=>onAction(user, 'decline')}
                                                disabledReason={busyReason}
                                                className={actionBaseClass}
                                                enabledClassName="bg-red-600 text-white hover:bg-red-700"
                                                disabledClassName={actionDisabledClass}
                                            >
                                                Decline
                                            </ActionButton>
                                        </>
                                    )}

                                    {tab === 'active' && (
                                        <>
                                            {!user.has_password && (
                                                <ActionButton
                                                    onClick={()=>onAction(user, 'send-password-link')}
                                                    disabledReason={busyReason}
                                                    className={actionBaseClass}
                                                    enabledClassName="bg-gray-800 text-white hover:bg-gray-900"
                                                    disabledClassName={actionDisabledClass}
                                                >
                                                    Resend invite
                                                </ActionButton>
                                            ) }

                                            <ActionButton
                                                onClick={()=>onAction(user, 'deactivate')}
                                                disabledReason={busyReason ?? manageBlockedReason(user, currentUserId,'deactivate')}
                                                className={actionBaseClass}
                                                enabledClassName="bg-orange-600 text-white hover:bg-red-700"
                                                disabledClassName={actionDisabledClass}
                                            >
                                                Deactivate
                                            </ActionButton>

                                        {!isPending && (
                                            <ActionButton
                                                onClick={()=>onAction(user, 'delete')}
                                                disabledReason={busyReason ?? deleteBlockedReason(user, currentUserId)}
                                                className={actionBaseClass}
                                                enabledClassName="bg-red-700 text-white hover:bg-red-800"
                                                disabledClassName={actionDisabledClass}
                                            >
                                                Delete
                                            </ActionButton>
                                        )}
                                        </>
                                    )}

                                    {tab === 'deactivated' && (
                                        <>

                                            <ActionButton
                                                onClick={()=>onAction(user, 'reactivate')}
                                                disabledReason={busyReason}
                                                className={actionBaseClass}
                                                enabledClassName="bg-teal-600 text-white hover:bg-teal-700"
                                                disabledClassName={actionDisabledClass}
                                            >
                                                {busy ? 'Working…' : 'Reactivate'}
                                            </ActionButton>

                                            {!isPending && (
                                            <ActionButton
                                                onClick={()=>onAction(user, 'delete')}
                                                disabledReason={busyReason ?? deleteBlockedReason(user, currentUserId)}
                                                className={actionBaseClass}
                                                enabledClassName="bg-red-700 text-white hover:bg-red-800"
                                                disabledClassName={actionDisabledClass}
                                            >
                                                Delete
                                            </ActionButton>
                                        )}
                                        </>
                                        

                                        
                                    )}
                                </div>
                            </td>
                        </tr>
                    )
                })}
            </tbody>
            
        </table>
      
    </div>
  )
}

export default UsersTable
