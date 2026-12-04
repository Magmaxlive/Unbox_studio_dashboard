import { getRoleLabel } from "./userRole";
import type { UserRole } from "../../types/Users";

interface UserRoleBadgeProps{
    role : UserRole;
    isSuperAdmin? : boolean;
}

const UserRoleBadge = ({ role, isSuperAdmin = false }:UserRoleBadgeProps) => {
    const style = isSuperAdmin
        ? 'bg-violet-100 text-violet-800'
        : role === 'admin'
            ? 'bg-blue-50 text-blue-700'
            : 'bg-gray-100 text-gray-700';

    return (
        <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
            {getRoleLabel(role, isSuperAdmin)}
        </span>
    )
}
export default UserRoleBadge