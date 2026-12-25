import { useFosterAccess } from '@/hooks/useFosterAccess';
import { useRef, useState } from 'react';
import { Camera, ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { KittenPhoto, useAddKittenPhotos, useRemoveKittenPhoto } from '@/hooks/useKittenPhotos';

interface Props {
  kittenId: string;
  kittenName: string;
  photos: KittenPhoto[];
  loading?: boolean;
}

export function KittenPhotos({ kittenId, kittenName, photos, loading }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState<KittenPhoto | null>(null);
  const add = useAddKittenPhotos();
  const remove = useRemoveKittenPhoto();
  const { isFoster } = useFosterAccess();

  const handleFiles = (list: FileList | null) => {
    const files = Array.from(list ?? []);
    if (cameraRef.current) cameraRef.current.value = '';
    if (galleryRef.current) galleryRef.current.value = '';
    if (!files.length) return;
    add.mutate(
      { kittenId, files },
      {
        onSuccess: (count) => toast.success(count === 1 ? 'Bildet er lagret' : `${count} bilder er lagret`),
        onError: () => toast.error('Kunne ikke laste opp bildet. Prøv igjen.'),
      },
    );
  };

  const handleRemove = (photo: KittenPhoto) => {
    remove.mutate(
      { kittenId, key: photo.key },
      {
        onSuccess: () => { setOpen(null); toast.success('Bildet er slettet'); },
        onError: () => toast.error('Kunne ikke slette bildet'),
      },
    );
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Button type="button" variant="outline" className="min-h-11" disabled={add.isPending} onClick={() => cameraRef.current?.click()}>
          {add.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Camera className="h-4 w-4 mr-2" />}
          Ta bilde
        </Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={add.isPending} onClick={() => galleryRef.current?.click()}>
          <ImagePlus className="h-4 w-4 mr-2" />
          Last opp bilde
        </Button>
      </div>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handleFiles(e.target.files)} />
      <input ref={galleryRef} type="file" accept="image/*" multiple className="hidden" aria-label={`Last opp bilde av ${kittenName}`} onChange={(e) => handleFiles(e.target.files)} />

      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="h-5 w-5 animate-spin text-muted-foreground" /></div>
      ) : photos.length === 0 ? (
        <p className="rounded-lg border border-dashed py-8 text-center text-sm text-muted-foreground">Ingen bilder ennå</p>
      ) : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {photos.map((photo, i) => (
            <button key={photo.key} type="button" onClick={() => setOpen(photo)} className="aspect-square overflow-hidden rounded-md border hover:opacity-80">
              <img src={photo.url} alt={`${kittenName} – bilde ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-3xl">
          <DialogTitle>{kittenName}</DialogTitle>
          {open && (
            <>
              <img src={open.url} alt={kittenName} className="max-h-[70vh] w-full rounded-md object-contain" />
              {!isFoster && <Button variant="destructive" className="min-h-11 justify-self-start" disabled={remove.isPending} onClick={() => handleRemove(open)}>
                <Trash2 className="h-4 w-4 mr-2" />
                {remove.isPending ? 'Sletter…' : 'Slett bildet'}
              </Button>}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
