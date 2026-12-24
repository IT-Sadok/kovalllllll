import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { deleteBuild, getBuilds } from '../api/builds';
import { getErrorMessage } from '../api/errors';
import SavedBuildCard from '../components/builds/SavedBuildCard';
import Button from '../components/ui/Button';
import EmptyState from '../components/ui/EmptyState';
import { QuadIcon } from '../components/ui/icons';
import Modal from '../components/ui/Modal';
import Skeleton from '../components/ui/Skeleton';
import { useAddBuildToCart } from '../hooks/useAddBuildToCart';
import { buildItems, useBuilderStore } from '../store/builderStore';
import type { SavedBuild } from '../types';

const MyBuildsPage: React.FC = () => {
  const navigate = useNavigate();
  const { parts, saved, loadBuild, clear } = useBuilderStore();
  const [deleteTarget, setDeleteTarget] = useState<SavedBuild | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<SavedBuild | null>(null);
  const { addBuildToCart, isPending: addingToCart } = useAddBuildToCart();
  const builderPartCount = buildItems(parts).length;

  const { data: builds, isLoading, isError } = useQuery({ queryKey: ['builds'], queryFn: getBuilds });

  const deleteMutation = useMutation({
    mutationFn: (build: SavedBuild) => deleteBuild(build.id),
    onSuccess: (_, build) => {
      if (saved?.id === build.id) clear();
      toast.success(`Deleted "${build.name}"`);
      setDeleteTarget(null);
    },
    onError: (error: unknown) => toast.error(getErrorMessage(error, 'Failed to delete the build')),
  });

  const openInBuilder = (build: SavedBuild) => {
    loadBuild(build);
    navigate('/builder');
  };

  const requestOpen = (build: SavedBuild) => {
    if (builderPartCount > 0 && saved?.id !== build.id) {
      setReplaceTarget(build);
    } else {
      openInBuilder(build);
    }
  };

  const addToCart = (build: SavedBuild) => {
    const availableItems = build.items.filter((item) => item.isAvailable);
    addBuildToCart(availableItems.map((item) => ({ productId: item.productId, quantity: item.quantity })));
  };

  const renderBuilds = () => {
    if (isLoading) {
      return (
        <div className="space-y-3.5">
          <Skeleton className="h-80 w-full" count={2} />
        </div>
      );
    }

    if (isError && !builds) {
      return <EmptyState title="Your builds could not be loaded" description="Refresh the page to try again." />;
    }

    if (!builds || builds.length === 0) {
      return (
        <EmptyState
          icon={<QuadIcon className="w-8 h-8" />}
          title="No saved builds yet"
          description="Put a quad together in the builder and save it to find it here."
          action={<Button onClick={() => navigate('/builder')} id="my-builds-empty-cta">Open the builder</Button>}
        />
      );
    }

    return (
      <ul className="space-y-3.5">
        {builds.map((build) => (
          <SavedBuildCard
            key={build.id}
            build={build}
            inBuilder={saved?.id === build.id}
            addingToCart={addingToCart}
            onOpen={() => requestOpen(build)}
            onAddToCart={() => addToCart(build)}
            onDelete={() => setDeleteTarget(build)}
          />
        ))}
      </ul>
    );
  };

  const buildCount = builds?.length ?? 0;

  return (
    <div className="page-enter max-w-250 mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-3.5 mb-4">
        <h1 className="label-heading text-[30px]">My builds</h1>
        {buildCount > 0 && (
          <>
            <span className="text-sm text-ink-soft">{buildCount} {buildCount === 1 ? 'build' : 'builds'}</span>
            <Link
              to="/builder"
              id="my-builds-new"
              className="max-sm:hidden ml-auto px-5 py-2.5 rounded-md border border-field bg-white text-sm font-semibold text-brand hover:border-brand hover:bg-pale"
            >
              Open the builder
            </Link>
          </>
        )}
      </div>

      {renderBuilds()}

      <Modal isOpen={!!replaceTarget} onClose={() => setReplaceTarget(null)} title={`Open "${replaceTarget?.name}"?`} size="sm" light>
        <p className="mb-5 text-sm text-ink-soft">
          It will replace the {builderPartCount === 1 ? 'part' : `${builderPartCount} parts`} in the builder now.
          Save {builderPartCount === 1 ? 'it' : 'them'} first if you need {builderPartCount === 1 ? 'it' : 'them'}.
        </p>
        <div className="flex gap-3">
          <Button onClick={() => replaceTarget && openInBuilder(replaceTarget)} id="build-replace-confirm">Replace and open</Button>
          <Button variant="outline" onClick={() => setReplaceTarget(null)} id="build-replace-cancel">Cancel</Button>
        </div>
      </Modal>

      <Modal isOpen={!!deleteTarget} onClose={() => setDeleteTarget(null)} title={`Delete "${deleteTarget?.name}"?`} size="sm" light>
        <p className="mb-5 text-sm text-ink-soft">You cannot undo this.</p>
        <div className="flex gap-3">
          <Button
            variant="danger"
            loading={deleteMutation.isPending}
            onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
            id="build-delete-confirm"
          >
            Delete
          </Button>
          <Button variant="outline" onClick={() => setDeleteTarget(null)} id="build-delete-cancel">Cancel</Button>
        </div>
      </Modal>
    </div>
  );
};

export default MyBuildsPage;
