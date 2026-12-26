import { receiptIsPdf } from '@/lib/receiptPaths';
import { useState, useCallback } from 'react';
import { Camera, Upload, Clipboard, X, Image as ImageIcon, Loader2, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useReceiptUrls } from '@/hooks/useReceiptUrls';

interface LitterReceiptsEditorProps {
  images: string[];
  onChange: (images: string[]) => void;
  litterId?: string;
}

export function LitterReceiptsEditor({ images, onChange, litterId }: LitterReceiptsEditorProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const urls = useReceiptUrls(images);

  const uploadImage = useCallback(async (file: File) => {
    if (!file.type.startsWith('image/') && file.type !== 'application/pdf') {
      toast.error('Vennligst velg et bilde eller en PDF');
      return;
    }

    setIsUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not signed in');
      const fileExt = file.type === 'application/pdf' ? 'pdf' : file.name.split('.').pop();
      const fileName = `${litterId || 'new'}-${crypto.randomUUID()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('litter-receipts')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      onChange([...images, filePath]);
      toast.success('Vedlegg lastet opp');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Kunne ikke laste opp bilde');
    } finally {
      setIsUploading(false);
    }
  }, [images, onChange, litterId]);

  const handlePaste = useCallback(async () => {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        for (const type of item.types) {
          if (type.startsWith('image/')) {
            const blob = await item.getType(type);
            const file = new File([blob], `paste-${Date.now()}.png`, { type });
            await uploadImage(file);
            return;
          }
        }
      }
      toast.error('Ingen bilde funnet i utklippstavlen');
    } catch (error) {
      console.error('Paste error:', error);
      toast.error('Kunne ikke lime inn. Prøv å laste opp filen direkte.');
    }
  }, [uploadImage]);

  const removeImage = (indexToRemove: number) => {
    onChange(images.filter((_, index) => index !== indexToRemove));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium">Kvitteringer og dokumenter</h4>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handlePaste}
            disabled={isUploading}
          >
            <Clipboard className="h-4 w-4 mr-2" />
            Lim inn
          </Button>
          <label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              disabled={isUploading}
            >
              <span>
                <Upload className="h-4 w-4 mr-2" />
                Last opp
              </span>
            </Button>
            <input
              type="file"
              accept="image/*,application/pdf"
              aria-label="Last opp dokumentasjon"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadImage(file);
              }}
            />
          </label>
          <label>
            <Button
              type="button"
              variant="outline"
              size="sm"
              asChild
              disabled={isUploading}
            >
              <span>
                <Camera className="h-4 w-4 mr-2" />
                Kamera
              </span>
            </Button>
            <input
              type="file"
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadImage(file);
              }}
            />
          </label>
        </div>
      </div>

      <div
        className={`border-2 border-dashed rounded-lg p-4 transition-colors ${
          isDragging 
            ? 'border-primary bg-primary/5' 
            : 'border-muted-foreground/25 hover:border-muted-foreground/50'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) uploadImage(file);
        }}
      >
        {isUploading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <span className="ml-2 text-sm text-muted-foreground">Laster opp...</span>
          </div>
        ) : images.length === 0 ? (
          <div className="text-center py-4">
            <ImageIcon className="h-8 w-8 mx-auto text-muted-foreground/50 mb-2" />
            <p className="text-sm text-muted-foreground">
              Dra og slipp kvitteringer her, eller bruk knappene over
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((url, index) => (
              <div key={index} className="relative group">
                {receiptIsPdf(url) ? <a href={urls[url]} target="_blank" rel="noopener noreferrer" className="flex h-24 flex-col items-center justify-center gap-2 rounded-md border bg-muted text-sm"><FileText className="h-6 w-6" />Åpne PDF {index + 1}</a> : <img src={urls[url]} alt={`Kvittering ${index + 1}`} className="w-full h-24 object-cover rounded-md border bg-muted" />}
                <button
                  type="button"
                  aria-label={`Fjern vedlegg ${index + 1} fra listen`}
                  onClick={() => removeImage(index)}
                  className="absolute top-1 right-1 p-1 bg-destructive text-destructive-foreground rounded-full opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}