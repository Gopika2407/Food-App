import { useState } from 'react';
import { motion } from 'framer-motion';
import { ImagePlus, Upload, X } from 'lucide-react';

export default function ImageUploader({
  file,
  previewUrl,
  onSelectFile,
  onClear = null,
  uploadProgress = 0,
  uploading = false,
}) {
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer?.files?.[0];
    if (dropped) onSelectFile(dropped);
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 items-center">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-6 text-center transition-colors ${
          dragging
            ? 'border-[#16865B] bg-[#E8F5EC]'
            : 'border-[#E4EAE5] bg-[#F7F9F6] hover:border-[#16865B]/50 hover:bg-[#E8F5EC]/35'
        }`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#16865B] shadow-xs border border-[#E4EAE5]">
          <Upload className="h-5 w-5" />
        </div>
        <span className="mt-3 text-sm font-semibold text-[#182B22]">
          {file ? file.name : 'Drag & drop or click to upload'}
        </span>
        <span className="mt-1 text-xs text-[#718078]">
          JPEG, PNG, or WebP up to 5 MB
        </span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const chosen = e.target.files?.[0];
            if (chosen) onSelectFile(chosen);
          }}
          className="hidden"
        />

        {uploading && (
          <div className="mt-4 w-full max-w-[200px]">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E4EAE5]">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(15, uploadProgress)}%` }}
                className="h-full rounded-full bg-[#16865B]"
              />
            </div>
            <p className="mt-1 text-[11px] font-medium text-[#105C40]">
              Uploading image...
            </p>
          </div>
        )}
      </label>

      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-[#E4EAE5] bg-[#E8F5EC]/40 flex items-center justify-center">
        {previewUrl ? (
          <>
            <img
              src={previewUrl}
              alt="Food upload preview"
              className="h-full w-full object-cover"
            />
            {onClear && (
              <button
                type="button"
                onClick={onClear}
                className="absolute right-2.5 top-2.5 rounded-lg bg-[#182B22]/75 p-1.5 text-white hover:bg-[#182B22]"
                aria-label="Remove image"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5 text-[#718078]">
            <ImagePlus className="h-6 w-6 text-[#16865B]/70" />
            <span className="text-xs">Food preview appears here</span>
          </div>
        )}
      </div>
    </div>
  );
}
