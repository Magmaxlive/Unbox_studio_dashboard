import { ExternalLink } from 'lucide-react'
import Modal from '../ui/Modal'
import { useAuth } from '../../contexts/AuthContext'
import UserRoleBadge from './UserRoleBadge'

interface RolesGuideModalProps {
    isOpen : boolean;
    onClose : () => void;
}

// Django admin lives on the API's server: same origin as VITE_API_BASE_URL
function djangoAdminUrl() : string {
    try {
        return `${new URL(import.meta.env.VITE_API_BASE_URL).origin}/admin/`;
    } catch {
        return '/admin/';
    }
}

const sectionTitle = "text-sm font-semibold text-gray-900"
const stepClass = "ml-5 list-decimal space-y-1.5 text-sm text-gray-700"

const RolesGuideModal = ({ isOpen, onClose }:RolesGuideModalProps) => {
    const { user } = useAuth();
    const isSuperAdmin = Boolean(user?.is_super_admin);

  return (
    <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="How roles work"
        description="Who can do what on Unbox, and how roles are changed."
        maxWidth="max-w-2xl"
    >
        <div className="space-y-6">
            {/* the three roles */}
            <div className="overflow-hidden rounded-xl border border-gray-200">
                {[
                    { role : 'contributor' as const, superAdmin : false, text : 'Creates and submits their own blogs and videos. Joins by signing up (and being approved) or by invitation.' },
                    { role : 'admin' as const, superAdmin : false, text : 'Reviews, publishes, rejects, archives and edits any content. Manages categories. Invites, deactivates and reactivates contributors.' },
                    { role : 'admin' as const, superAdmin : true, text : 'Everything a content admin can do, plus new contributor applications in the daily summary email, and full access to Django admin.' },
                ].map((item)=>(
                    <div key={`${item.role}-${item.superAdmin}`} className="flex items-start gap-4 border-b border-gray-100 p-4 last:border-0">
                        <div className="w-28 shrink-0 pt-0.5">
                            <UserRoleBadge role={item.role} isSuperAdmin={item.superAdmin} />
                        </div>
                        <p className="text-sm text-gray-700">{item.text}</p>
                    </div>
                ))}
            </div>

            {/* why */}
            <div className="space-y-2">
                <h3 className={sectionTitle}>Why admin roles are changed in Django admin</h3>
                <p className="text-sm leading-6 text-gray-600">
                    Admin roles give wide access, so they're kept out of the dashboard on purpose: a content
                    admin's account can never promote itself or create new super admins. That's also why
                    admin and super admin accounts can't be deactivated or deleted from this page.
                </p>
            </div>

            {isSuperAdmin ? (
                <>
                    <div className="space-y-2">
                        <h3 className={sectionTitle}>Make someone a super admin</h3>
                        <ol className={stepClass}>
                            <li>
                                Open Django admin and sign in with <strong>your usual Unbox email and password</strong>.
                                Then go to <strong>Accounts → Users</strong>, and find them by email.
                            </li>
                            <li>Set <strong>Role</strong> to Admin and <strong>Approval status</strong> to Approved, with <strong>Active</strong> ticked.</li>
                            <li>Tick <strong>Staff status</strong> and <strong>Superuser status</strong>, then <strong>Save</strong>.</li>
                            <li>Ask them to sign out of the dashboard and back in.</li>
                        </ol>
                    </div>

                    <div className="space-y-2">
                        <h3 className={sectionTitle}>Make someone a content admin</h3>
                        <ol className={stepClass}>
                            <li>In Django admin, open their account.</li>
                            <li>Set <strong>Role</strong> to Admin, and leave <strong>Staff status</strong> and <strong>Superuser status</strong> unticked.</li>
                        </ol>
                    </div>

                    <div className="space-y-2">
                        <h3 className={sectionTitle}>Remove admin rights</h3>
                        <p className="text-sm leading-6 text-gray-600">
                            Untick <strong>Superuser status</strong> and <strong>Staff status</strong> to make a super admin a
                            content admin. Also set <strong>Role</strong> to Contributor to remove admin access completely.
                        </p>
                    </div>

                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                        Keep at least two super admins, and never remove the last one. If nobody can sign in
                        to Django admin, a developer can create one on the server with
                        <code className="mx-1 rounded bg-amber-100 px-1">python manage.py createsuperuser</code>.
                    </div>

                                        <div className="space-y-2">
                        <a
                            href={djangoAdminUrl()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 rounded-lg bg-gray-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-700"
                        >
                            Open Django admin <ExternalLink size={14} />
                        </a>
                        <p className="text-xs text-gray-500">
                            Sign in with the same email and password you use here. There's no separate Django admin account.
                        </p>
                    </div>
                </>
            ) : (
                <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
                    To make someone a content admin or super admin, or to remove admin rights,
                    ask a super admin. Only they can sign in to Django admin.
                </div>
            )}
        </div>
    </Modal>
  )
}

export default RolesGuideModal