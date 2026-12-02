import UploadPanel from "../../components/UploadPanel";

export const metadata = { title: "Upload photo | ParkSense" };

export default function UploadPage() {
  return (
    <div className="page">
      <div className="page-head">
        <h1>Upload or take a photo</h1>
        <p>Choose a picture from your device or take one with your camera. The result appears together with every processing step.</p>
      </div>
      <UploadPanel />
    </div>
  );
}
