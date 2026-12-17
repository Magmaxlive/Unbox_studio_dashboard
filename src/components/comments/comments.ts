import { getRoleLabel } from '../users/userRole'
import type { ReviewComment } from '../../types/Comments'

// "Mere · Content admin"; the author's own role isn't shown (it's their item)
export function commentWriter(comment:Pick<ReviewComment, 'author_name' | 'author_role' | 'author_is_super_admin'>) {
    return {
        name : comment.author_name ?? 'a removed user',
        role : comment.author_role === 'admin' ? getRoleLabel('admin', comment.author_is_super_admin) : null,
    };
}
