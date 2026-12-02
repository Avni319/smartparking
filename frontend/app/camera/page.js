import CameraPanel from "../../components/CameraPanel";

export const metadata = { title: "Live camera | ParkSense" };

export default function CameraPage() {
  return (
    <div className="page">
      <div className="page-head">
        <h1>Live camera</h1>
        <p>Use your webcam or phone camera. Frames are analysed about once a second and the result is drawn on the video.</p>
      </div>
      <CameraPanel />
    </div>
  );
}
