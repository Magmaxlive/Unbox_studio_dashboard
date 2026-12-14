import { useEffect,useState } from 'react'
import { isAxiosError } from 'axios'
import { toast } from 'sonner'
import DeclineDialog from '../DeclineDialog'
import InviteUserDialog from '../InviteUserDialog'
import ConfirmDialog from '../../ui/ConfirmDialog'
import UsersTable from '../UsersTable'
import type { User,UserFilter,UserRole,UserStatusTab,UserAction,UserRoleFilter } from '../../../types/Users'
import Pagination from '../../ui/Pagination'
import { useUsers,useUserAction,useUserCounts } from '../../../hooks/queries/users'
import { useAuth } from '../../../contexts/AuthContext'
import { useSearchParams } from 'react-router-dom'
import UseDebounce from '../../../hooks/UseDebounce'
import UserFilters from '../UserFilters'
import { handleMutationError } from '../../../utlis/handleMutationError'
import { HelpCircle, UserPlus } from 'lucide-react'
import RolesGuideModal from '../RoleGuideModal'
import { TOUR_TARGETS } from '../../tour/tourSteps'

const PAGE_SIZE = 12;
// const USER_ROLES : UserRole[] = ['admin','contributor'];
const TABS : { value : UserStatusTab; label : string }[] = [
    { value : 'pending' , label : 'Pending' },
    { value : 'active' , label : 'Active' },
    { value : 'deactivated' , label : 'Deactivated' },
];


const UserPage = () => {
    const { user:currentUser } = useAuth();
    const [searchParms,setSearchParams] = useSearchParams();

    const [isGuideOpen, setIsGuideOpen] = useState(false);

        // filter live in the URL
    const tabParam = searchParms.get('status') as UserStatusTab | null ;
    const tab : UserStatusTab = tabParam && TABS.some((t)=>t.value === tabParam) ? tabParam : 'active';


    const pageParam = Number(searchParms.get('page'))
    const currentPage = Number.isInteger(pageParam) && pageParam > 1 ? pageParam : 1;

    const ROLE_FILTERS : UserRoleFilter[] = ['super_admin', 'admin', 'contributor'];

    const roleParam = searchParms.get('role') ?? '';
    const role : UserRoleFilter | '' = ROLE_FILTERS.includes(roleParam as UserRole)
    ? roleParam as UserRole : '';

    
    const urlsearch = (searchParms.get('search') ?? '').trim();

    const updateParams = (
        changes : Record<string, string | null>,
        { resetPage = true, replace = false } = {}) => {
        setSearchParams((previous)=>{
            const next = new URLSearchParams(previous);
            Object.entries(changes).forEach(([key, value])=>{
                if (value) next.set(key, value);
                else next.delete(key);
            });
            if (resetPage) next.delete('page');
            return next;
        }, { replace });
    }

    const [searchInput,setSearchInput] = useState(urlsearch);
    // debounced search
    const debouncedSearch = UseDebounce(searchInput.trim());

    // typing - url
    useEffect(()=>{
        if (debouncedSearch !== urlsearch){
            updateParams({search : debouncedSearch || null},{replace:true});
        }
        // only when the typed search settles: the URL changing (back/forward) mustn't write it back
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[debouncedSearch])

    // the URL changed (back/forward, Clear filters): show its search in the box.
    // Adjusted during render rather than in an effect.
    const [syncedSearch,setSyncedSearch] = useState(urlsearch);
    if (urlsearch !== syncedSearch) {
        setSyncedSearch(urlsearch);
        if (urlsearch !== searchInput.trim()) setSearchInput(urlsearch);
    }

    const filters : UserFilter = { page:currentPage, status : tab };
    if (urlsearch) filters.search = urlsearch;
    if (role) filters.role = role;
    

    const {data,isLoading,isFetching,error,isError,refetch} = useUsers(filters);
    const { data:counts } = useUserCounts();
    const actionMutation = useUserAction();

    const users = data?.results ?? []
    const totalCount = data?.count ?? 0;
    const totalPages = Math.ceil(totalCount/PAGE_SIZE);
    const hasActiveFilters = Boolean(urlsearch || role);

    // this page stopped existing
    const pageGone = currentPage > 1 && isError && isAxiosError(error) && error.response?.status === 404;
    useEffect(()=>{
        if (pageGone) updateParams({ page: currentPage > 2 ? String(currentPage - 1) : null },{ resetPage : false , replace : true });
        // updateParams is rebuilt every render; this only needs to react to the page disappearing
        // eslint-disable-next-line react-hooks/exhaustive-deps
    },[pageGone,currentPage])

    
    // actions
    const [busyId,setBusyId] = useState<string | null>(null);
    const [toDecline,setToDecline] = useState<User | null>(null);
    const [toDeactivate, setToDeactivate] = useState<User | null>(null);
    const [isInviteOpen, setIsInviteOpen] = useState(false);
    const [toDelete,setToDelete] = useState<User|null>(null);

    const run = (user:User, action:UserAction, body?:Record<string, unknown>, after?:()=>void) => {
        setBusyId(user.id);
        actionMutation.mutate({ id : user.id, action, body }, {
            onSuccess : (result)=>{ toast.success(result.detail); after?.(); },
            onError : (error)=>{ handleMutationError(error); after?.(); },
            onSettled : ()=>setBusyId(null),
        });
    }

    const handleAction = (user:User, action:UserAction) => {
        if (action === 'decline') return setToDecline(user);
        if (action === 'deactivate') return setToDeactivate(user);
        if (action === 'delete') return setToDelete(user);
        run(user, action);
    }

    const renderContent = () => {
        if (isLoading || pageGone) return <p className="text-sm text-gray-500">Loading users...</p>;

        if (isError) {
            return (
                <div className="rounded-xl border border-red-100 bg-white px-6 py-10 text-center">
                    <p className="text-sm text-red-600">{error.message || 'Failed to load users.'}</p>
                    <button type="button" onClick={()=>refetch()} className="mt-4 cursor-pointer rounded-lg border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50">
                        Retry
                    </button>
                </div>
            )
        }

        if (!users.length) {
            const emptyText : Record<UserStatusTab, string> = {
                pending : 'No applications waiting. New contributor applications will appear here once their email is confirmed.',
                active : 'No active users yet.',
                deactivated : 'No deactivated accounts.',
            };
            return (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
                    <h3 className="font-semibold text-gray-900">{hasActiveFilters ? 'No users match your filters' : 'Nothing here'}</h3>
                    <p className="mt-1 text-sm text-gray-500">{hasActiveFilters ? 'Try a different search or role.' : emptyText[tab]}</p>
                </div>
            )
        }

        return (
            <UsersTable
                users={users}
                tab={tab}
                currentUserId={currentUser?.id}
                isFetching={isFetching}
                busyId={busyId}
                onAction={handleAction}
            />
        )
    }

  return (
    <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold sm:text-3xl">Users</h1>
            
            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={()=>setIsGuideOpen(true)}
                    data-tour={TOUR_TARGETS.usersRolesGuide}
                    className="flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                >
                    <HelpCircle size={16} /> How roles work
                </button>
                <button
                type="button"
                onClick={()=>setIsInviteOpen(true)}
                data-tour={TOUR_TARGETS.usersInvite}
                className="flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
            >
                <UserPlus size={16} /> Invite
            </button>
            </div>
        </div>

        {/* status tabs with counts */}
        <div data-tour={TOUR_TARGETS.usersTabs} className="flex flex-wrap gap-2" role="tablist" aria-label="Account status">
            {TABS.map(({ value, label })=>{
                const selected = value === tab;
                const count = counts?.[value];
                return (
                    <button
                        key={value}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={()=>updateParams({ status : value === 'active' ? null : value })}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
                            selected ? 'bg-gray-900 text-white' : 'bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {label}
                        {count !== undefined && (
                            <span className={`rounded-full px-2 py-0.5 text-xs ${
                                value === 'pending' && count > 0 && !selected ? 'bg-amber-400 font-bold text-gray-900'
                                : selected ? 'bg-white/20' : 'bg-gray-100 text-gray-600'
                            }`}>
                                {count}
                            </span>
                        )}
                    </button>
                )
            })}
        </div>

        <UserFilters
            search={searchInput}
            role={role}
            onRoleChange={(value)=>updateParams({ role : value || null })}
            onSearchChange={setSearchInput}
            onClear={()=>{ setSearchInput(''); updateParams({ search : null, role : null }); }}
        />

        {renderContent()}

        {!isError && (
            <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={(page)=>updateParams({ page : page > 1 ? String(page) : null }, { resetPage : false })}
                isLoading={isFetching}
            />
        )}

        <InviteUserDialog isOpen={isInviteOpen} onclose={()=>setIsInviteOpen(false)} />

        <DeclineDialog
            isOpen={!!toDecline}
            applicantName={toDecline?.name ?? ''}
            isSubmitting={busyId === toDecline?.id}
            onConfirm={(reason)=>{ if (toDecline) run(toDecline, 'decline', { reason }, ()=>setToDecline(null)); }}
            onClose={()=>setToDecline(null)}
        />

        <ConfirmDialog
            isOpen={!!toDeactivate}
            title="deactivate account?"
            description={`${toDeactivate?.name ?? ''} won't be able to log in, and will be logged out on every device straight away. Their published content stays online. You can reactivate them later.`}
            confirmText="deactivate"
            loadingText="Deactivating..."
            isLoading={busyId === toDeactivate?.id}
            onConfirm={()=>{ if (toDeactivate) run(toDeactivate, 'deactivate', undefined, ()=>setToDeactivate(null)); }}
            onClose={()=>{ if (!busyId) setToDeactivate(null); }}
        />

        <ConfirmDialog
            isOpen={!!toDelete}
            title="delete account permanently?"
            description={`${toDelete?.name ?? ''} (${toDelete?.email ?? ''}) will be removed for good. This cannot be undone.`}
            confirmText="delete account"
            loadingText="Deleting..."
            confirmPhrase="delete"
            isLoading={busyId === toDelete?.id}
            onConfirm={()=>{ if (toDelete) run(toDelete, 'delete', undefined, ()=>setToDelete(null)); }}
            onClose={()=>{ if (!busyId) setToDelete(null); }}
        />

        <RolesGuideModal isOpen={isGuideOpen} onClose={()=>setIsGuideOpen(false)} />
    </div>
  )
}

export default UserPage