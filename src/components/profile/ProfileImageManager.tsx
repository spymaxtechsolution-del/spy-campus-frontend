import * as React from "react";
import { Camera, Trash2, Upload, RotateCw, AlertCircle, CheckCircle2, User, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import {
  profileImageService,
  validateImageFile,
} from "@/services/profileImage";

interface ProfileImageManagerProps {
  role: "admin" | "student";
  schoolId?: string;
  studentId?: string;
  fallbackText?: string;
  avatarClassName?: string;
  className?: string;
  onImageChange?: () => void;
}

export function ProfileImageManager({
  role,
  schoolId,
  studentId,
  fallbackText = "User",
  avatarClassName = "h-24 w-24 sm:h-28 sm:w-28 text-2xl font-bold bg-royal-600 text-white",
  className = "",
  onImageChange,
}: ProfileImageManagerProps) {
  const { toast } = useToast();
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Current loaded image URL
  const [imageUrl, setImageUrl] = React.useState<string | null>(null);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);

  // Upload/Update Preview Dialog State
  const [previewFile, setPreviewFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = React.useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = React.useState<boolean>(false);

  // Delete Confirmation Dialog State
  const [isDeleteOpen, setIsDeleteOpen] = React.useState<boolean>(false);
  const [isDeleting, setIsDeleting] = React.useState<boolean>(false);

  // Load existing profile image
  const loadImage = React.useCallback(async () => {
    try {
      setIsLoading(true);
      let blob: Blob | null = null;
      if (role === "admin") {
        blob = await profileImageService.getAdminImageBlob(schoolId);
      } else {
        blob = await profileImageService.getStudentImageBlob(schoolId, studentId);
      }

      if (blob) {
        const url = URL.createObjectURL(blob);
        setImageUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return url;
        });
      } else {
        setImageUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
      }
    } catch (err: any) {
      console.warn("Could not load profile image:", err);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    } finally {
      setIsLoading(false);
    }
  }, [role, schoolId, studentId]);

  React.useEffect(() => {
    loadImage();
    return () => {
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [loadImage]);

  // Handle file selection from disk
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate
    const validation = validateImageFile(file);
    if (!validation.valid) {
      toast({
        title: "Invalid Image",
        description: validation.error || "Please select a valid JPEG or PNG file under 5 MB.",
        variant: "error",
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    // Set preview
    const objectUrl = URL.createObjectURL(file);
    setPreviewFile(file);
    setPreviewUrl(objectUrl);
    setIsPreviewOpen(true);

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Close preview and revoke temp URL
  const handleClosePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setPreviewFile(null);
    setIsPreviewOpen(false);
  };

  // Submit Upload or Update
  const handleUploadOrUpdate = async () => {
    if (!previewFile) return;

    try {
      setIsSubmitting(true);
      const isUpdate = Boolean(imageUrl);

      let res: { message: string };
      if (role === "admin") {
        if (isUpdate) {
          res = await profileImageService.updateAdminImage(previewFile, schoolId);
        } else {
          res = await profileImageService.uploadAdminImage(previewFile, schoolId);
        }
      } else {
        if (isUpdate) {
          res = await profileImageService.updateStudentImage(previewFile, schoolId, studentId);
        } else {
          res = await profileImageService.uploadStudentImage(previewFile, schoolId, studentId);
        }
      }

      toast({
        title: "Photo Saved",
        description: res.message || "Profile image updated successfully.",
        variant: "success",
      });

      handleClosePreview();
      await loadImage();
      if (role === "admin") {
        window.dispatchEvent(new CustomEvent("admin-logo-updated"));
      } else if (role === "student") {
        window.dispatchEvent(new CustomEvent("student-photo-updated"));
      }
      onImageChange?.();
    } catch (err: any) {
      console.error("Failed to save profile image:", err);
      const msg = err?.response?.data?.message || err?.message || "Failed to save profile image.";
      toast({
        title: "Upload Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle Delete
  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      let res: { message: string };
      if (role === "admin") {
        res = await profileImageService.deleteAdminImage(schoolId);
      } else {
        res = await profileImageService.deleteStudentImage(schoolId, studentId);
      }

      toast({
        title: "Photo Deleted",
        description: res.message || "Profile image deleted successfully.",
        variant: "success",
      });

      setIsDeleteOpen(false);
      setImageUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
      if (role === "admin") {
        window.dispatchEvent(new CustomEvent("admin-logo-updated"));
      } else if (role === "student") {
        window.dispatchEvent(new CustomEvent("student-photo-updated"));
      }
      onImageChange?.();
    } catch (err: any) {
      console.error("Failed to delete profile image:", err);
      const msg = err?.response?.data?.message || err?.message || "Failed to delete profile image.";
      toast({
        title: "Delete Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className={`flex flex-col items-center sm:items-start gap-3 ${className}`}>
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        className="hidden"
      />

      <div className="relative group">
        <Avatar className={`border-4 border-white shadow-lg overflow-hidden ${avatarClassName}`}>
          {isLoading ? (
            <div className="flex h-full w-full items-center justify-center bg-navy-100 text-royal-600">
              <RotateCw className="h-6 w-6 animate-spin" />
            </div>
          ) : imageUrl ? (
            <AvatarImage
              src={imageUrl}
              alt={fallbackText}
              className="h-full w-full object-cover"
            />
          ) : (
            <AvatarFallback className="bg-royal-600 text-white font-bold">
              {fallbackText.slice(0, 2).toUpperCase()}
            </AvatarFallback>
          )}
        </Avatar>

        {/* Quick Change Overlay Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || isSubmitting}
          title={imageUrl ? "Change photo" : "Upload photo"}
          aria-label={imageUrl ? "Change photo" : "Upload photo"}
          className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-navy-900 text-gold-400 shadow-md ring-2 ring-white hover:bg-navy-800 transition-transform active:scale-95"
        >
          <Camera className="h-4 w-4" />
        </button>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
          disabled={isLoading || isSubmitting}
          className="h-7 text-xs font-semibold gap-1 px-2.5"
        >
          <Upload className="h-3.5 w-3.5 text-royal-600" />
          <span>{imageUrl ? "Change Photo" : "Upload Photo"}</span>
        </Button>

        {imageUrl && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
            disabled={isLoading || isSubmitting || isDeleting}
            className="h-7 text-xs font-semibold text-error-600 hover:text-error-700 hover:bg-error-50 gap-1 px-2"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </Button>
        )}
      </div>

      {/* Preview Dialog before Upload/Update */}
      <Dialog open={isPreviewOpen} onOpenChange={(open) => !open && handleClosePreview()}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-royal-600">
              <ImageIcon className="h-5 w-5" />
              <DialogTitle className="text-base font-bold text-navy-900">
                {imageUrl ? "Change Profile Photo" : "Upload Profile Photo"}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Preview your selected photo before uploading. The system will optimize it for best display.
            </DialogDescription>
          </DialogHeader>

          <div className="py-4 flex flex-col items-center justify-center space-y-3">
            <div className="relative h-44 w-44 rounded-full overflow-hidden border-4 border-navy-200 shadow-md bg-slate-50 flex items-center justify-center">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Selected Preview"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            {previewFile && (
              <div className="text-center text-xs space-y-0.5">
                <p className="font-semibold text-navy-900 truncate max-w-[260px]">{previewFile.name}</p>
                <p className="text-[11px] text-slate-400">
                  Size: {(previewFile.size / 1024).toFixed(1)} KB &bull; Type: {previewFile.type || "image"}
                </p>
              </div>
            )}
          </div>

          <DialogFooter className="border-t border-navy-100 pt-3 gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleClosePreview}
              disabled={isSubmitting}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={handleUploadOrUpdate}
              disabled={isSubmitting}
              className="text-xs font-semibold gap-1.5 bg-navy-900 hover:bg-navy-800 text-gold-300"
            >
              {isSubmitting ? (
                <>
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Uploading…</span>
                </>
              ) : (
                <>
                  <Upload className="h-3.5 w-3.5" />
                  <span>Save Photo</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="border-b border-navy-100 pb-3">
            <div className="flex items-center gap-2 text-error-600">
              <AlertCircle className="h-5 w-5" />
              <DialogTitle className="text-base font-bold text-navy-900">
                Delete Profile Photo
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-slate-500">
              Are you sure you want to remove your profile photo? Your account will revert to the default avatar.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="border-t border-navy-100 pt-3 gap-2 sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteOpen(false)}
              disabled={isDeleting}
              className="text-xs"
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="text-xs font-semibold gap-1.5"
            >
              {isDeleting ? (
                <>
                  <RotateCw className="h-3.5 w-3.5 animate-spin" />
                  <span>Deleting…</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Photo</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
