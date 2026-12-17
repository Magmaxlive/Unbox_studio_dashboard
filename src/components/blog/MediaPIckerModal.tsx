import { useState } from 'react'
import { Check, ImageOff, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import Modal from '../ui/Modal'
import Pagination from '../ui/Pagination'
import ConfirmDialog from '../ui/ConfirmDialog'
import { useAuth } from '../../contexts/AuthContext'
import { useDeleteMediaAsset, useMediaAssets, useMediaUsage } from '../../hooks/queries/media'
import type { MediaAsset, MediaFilter } from '../../types/Media'
import UseDebounce from '../../hooks/UseDebounce'
import { handleMutationError } from '../../utlis/handleMutationError'
import { describeImageDelete } from './imageUsage'

const PAGE_SIZE = 12;

interface MediaPickerModalProps {
    isOpen : boolean;
    selectedId? : string;
    onClose : () => void;
    onSelect : (asset:MediaAsset) => void;
    // an image was deleted: the backend already cleared it from every item using it
    onDeleted? : (assetId:string) => void;
}

const MediaPickerModal = ({ isOpen, selectedId, onClose, onSelect, onDeleted }:MediaPickerModalProps) => {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [page,setPage] = useState(1);
    const [searchInput,setSearchInput] = useState('');
    const search = UseDebounce(searchInput.trim());

    // the image waiting for delete confirmation
    const [deleteTarget,setDeleteTarget] = useState<MediaAsset | null>(null);
    const { data:usage, isError:usageFailed } = useMediaUsage(deleteTarget?.id ?? null);
    const deleteMutation = useDeleteMediaAsset();

    // only ready images: exactly what a blog cover may use
    const filters : MediaFilter = { media_type : 'image', status : 'ready', page };
    if (search) filters.search = search;

    // fetch only while the picker is open
    const { data, isLoading, isError, refetch, isFetching } = useMediaAssets(filters, { enabled : isOpen });

    const assets = data?.results ?? [];
    const totalPages = Math.ceil((data?.count ?? 0) / PAGE_SIZE);

    // contributors only see their own images; admins may delete any
    const canDelete = (asset:MediaAsset) => isAdmin || asset.uploaded_by === user?.id;

    const closeConfirm = () => {
        if (!deleteMutation.isPending) setDeleteTarget(null);
    }

    const confirmDelete = () => {
        const target = deleteTarget;
        if (!target) return;
        deleteMutation.mutate(target.id, {
            onSuccess : () => {
                toast.success('Image deleted');
                setDeleteTarget(null);
                onDeleted?.(target.id);
                // the last image on a later page: step back a page
                if (assets.length === 1 && page > 1) setPage(page - 1);
            },
            onError : (error) => handleMutationError(error),
        });
    }

    const renderBody = () => {
        if (isLoading) {
            return <p className="py-10 text-center text-sm text-gray-500">Loading images...</p>
        }

        if (isError) {
            return (
                <div className="py-10 text-center">
                    <p className="text-sm text-red-600">Couldn't load images.</p>
                    <button
                        type="button"
                        onClick={()=>refetch()}
                        className="mt-3 cursor-pointer rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
                    >
                        Retry
                    </button>
                </div>
            )
        }

        if (!assets.length) {
            return (
                <div className="flex flex-col items-center gap-2 py-10 text-center text-gray-500">
                    <ImageOff size={24} />
                    <p className="text-sm">
                        {search ? 'No images match your search.' : 'No images yet. Upload one from the cover image field.'}
                    </p>
                </div>
            )
        }

        return (
            <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
                {assets.map((asset)=>{
                    const isSelected = asset.id === selectedId;
                    return (
                        // two buttons side by side (a button can't contain another)
                        <div key={asset.id} className="group relative">
                            <button
                                type="button"
                                onClick={()=>onSelect(asset)}
                                aria-pressed={isSelected}
                                className={`relative w-full cursor-pointer overflow-hidden rounded-lg border-2 text-left transition ${
                                    isSelected ? 'border-gray-900' : 'border-transparent hover:border-gray-300'
                                }`}
                            >
                                {asset.thumbnail_url && (
                                    <img
                                        src={asset.thumbnail_url}
                                        alt={asset.alt_text}
                                        loading="lazy"
                                        className="aspect-square w-full bg-gray-100 object-cover"
                                    />
                                )}
                                {isSelected && (
                                    <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-gray-900 text-white">
                                        <Check size={14} />
                                    </span>
                                )}
                                <span className="block truncate px-1.5 pt-1.5 text-xs text-gray-700" title={asset.file_name}>
                                    {asset.file_name}
                                </span>
                                {isAdmin && (
                                    <span className="block truncate px-1.5 pb-1.5 text-[11px] capitalize text-gray-400">
                                        {asset.uploaded_by_name}
                                    </span>
                                )}
                            </button>

                            {canDelete(asset) && (
                                <button
                                    type="button"
                                    onClick={()=>setDeleteTarget(asset)}
                                    aria-label={`Delete ${asset.file_name}`}
                                    title="Delete image"
                                    className="absolute left-1.5 top-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full bg-red-600 text-white shadow transition hover:bg-red-700"
                                >
                                    <Trash2 size={14} />
                                </button>
                            )}
                        </div>
                    )
                })}
            </div>
        )
    }

  return (
    <>
        <Modal
            isOpen={isOpen}
            // Escape closes the confirmation first, not the whole picker
            onClose={deleteTarget ? closeConfirm : onClose}
            title="Choose an image"
            description={isAdmin ? 'All uploaded images.' : 'Images you have uploaded.'}
            maxWidth="max-w-3xl"
        >
            <div className="flex flex-col gap-4">
                <input
                    type="search"
                    value={searchInput}
                    onChange={(e)=>{ setSearchInput(e.target.value); setPage(1); }}
                    placeholder="Search by file name or alt text..."
                    aria-label="Search images"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-900"
                />

                {renderBody()}

                <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={setPage}
                    isLoading={isFetching}
                />
            </div>
        </Modal>

        {/* outside the Modal: its panel clips what's inside it */}
        <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="delete image?"
            description={usageFailed
                ? "Couldn't check where this image is used. Deleting it removes it from every item using it."
                : describeImageDelete(usage)}
            confirmText="delete image"
            loadingText="Deleting..."
            isLoading={deleteMutation.isPending}
            onConfirm={confirmDelete}
            onClose={closeConfirm}
        />
    </>
  )
}

export default MediaPickerModal
