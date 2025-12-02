import { useState, useEffect } from "react";
import type { ReactNode } from "react";
import Uppy from "@uppy/core";
import { DashboardModal } from "@uppy/react";
import "@uppy/core/dist/style.min.css";
import "@uppy/dashboard/dist/style.min.css";
import AwsS3 from "@uppy/aws-s3";
import type { UploadResult } from "@uppy/core";
import { Button } from "@/components/ui/button";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (
    result: UploadResult<Record<string, unknown>, Record<string, unknown>>
  ) => void;
  buttonClassName?: string;
  children: ReactNode;
}

/**
 * A file upload component that renders as a button and provides a modal interface for
 * file management.
 * 
 * Features:
 * - Renders as a customizable button that opens a file upload modal
 * - Provides a modal interface for:
 *   - File selection
 *   - File preview
 *   - Upload progress tracking
 *   - Upload status display
 * 
 * The component uses Uppy under the hood to handle all file upload functionality.
 * All file management features are automatically handled by the Uppy dashboard modal.
 * 
 * @param props - Component props
 * @param props.maxNumberOfFiles - Maximum number of files allowed to be uploaded
 *   (default: 1)
 * @param props.maxFileSize - Maximum file size in bytes (default: 10MB)
 * @param props.onGetUploadParameters - Function to get upload parameters (method and URL).
 *   Typically used to fetch a presigned URL from the backend server for direct-to-S3
 *   uploads.
 * @param props.onComplete - Callback function called when upload is complete. Typically
 *   used to make post-upload API calls to update server state and set object ACL
 *   policies.
 * @param props.buttonClassName - Optional CSS class name for the button
 * @param props.children - Content to be rendered inside the button
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 10485760, // 10MB default
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  children,
}: ObjectUploaderProps) {
  const [showModal, setShowModal] = useState(false);
  const [uppy] = useState(() => {
    const uppyInstance = new Uppy({
      restrictions: {
        maxNumberOfFiles,
        maxFileSize,
      },
      autoProceed: false,
    });

    // Add error handling for upload parameters with proper async handling
    const safeGetUploadParameters = async (): Promise<{
      method: "PUT";
      url: string;
    }> => {
      return new Promise(async (resolve, reject) => {
        try {
          const params = await onGetUploadParameters();
          // Ensure response is processed before resolving
          setTimeout(() => resolve(params), 0);
        } catch (error) {
          console.error("Error getting upload parameters:", error);
          setTimeout(() => reject(error), 0);
        }
      });
    };

    uppyInstance
      .use(AwsS3, {
        shouldUseMultipart: false,
        getUploadParameters: safeGetUploadParameters,
      })
      .on("complete", (result) => {
        // Ensure completion handler runs after message processing
        setTimeout(() => {
          try {
            onComplete?.(result);
          } catch (error) {
            console.error("Error in upload completion handler:", error);
          }
        }, 0);
      })
      .on("error", (error) => {
        console.error("Uppy upload error:", error);
      })
      .on("upload-error", (file, error, response) => {
        console.error("Upload error for file:", file?.name, error);
      });

    return uppyInstance;
  });

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (uppy) {
        try {
          uppy.cancelAll();
          uppy.getPlugin("AwsS3")?.uninstall();
        } catch (error) {
          console.error("Error during uppy cleanup:", error);
        }
      }
    };
  }, [uppy]);

  return (
    <div>
      <Button onClick={() => setShowModal(true)} className={buttonClassName}>
        {children}
      </Button>

      <DashboardModal
        uppy={uppy}
        open={showModal}
        onRequestClose={() => setShowModal(false)}
        proudlyDisplayPoweredByUppy={false}
      />
    </div>
  );
}