// Optional Editor preview helper for a Play Mode harness. No Recorder package required.
#if UNITY_EDITOR
using System;
using System.Globalization;
using System.IO;
using System.Linq;
using UnityEngine;
using UnityEngine.Rendering;

namespace PcCommands.VfxPreview
{
    public sealed class CameraFrames : IDisposable
    {
        readonly string directory;
        readonly RenderTexture buffer;
        Texture2D pixels;
        public int Count { get; private set; }

        public CameraFrames(string directory, int width, int height)
        {
            if (!Path.IsPathRooted(directory) || width <= 0 || height <= 0)
                throw new ArgumentException("Supply an absolute capture directory and positive dimensions.");
            if (SystemInfo.graphicsDeviceType == GraphicsDeviceType.Null)
                throw new NotSupportedException("Camera capture needs a graphics device.");
            Directory.CreateDirectory(directory);
            if (Directory.EnumerateFileSystemEntries(directory).Any())
                throw new IOException("Use an empty directory for each take.");
            this.directory = directory;
            buffer = RenderTexture.GetTemporary(width, height, 24, RenderTextureFormat.ARGB32);
            try
            {
                pixels = new Texture2D(width, height, TextureFormat.RGB24, false);
            }
            catch
            {
                RenderTexture.ReleaseTemporary(buffer);
                throw;
            }
        }

        // Call once for each recorded frame, after updating the effect and camera.
        public void Capture(Camera camera)
        {
            if (!pixels) throw new ObjectDisposedException(nameof(CameraFrames));
            if (!camera) throw new ArgumentNullException(nameof(camera));
            var previousTarget = camera.targetTexture;
            var previousActive = RenderTexture.active;
            try
            {
                if (GraphicsSettings.currentRenderPipeline == null)
                {
                    camera.targetTexture = buffer;
                    camera.Render();
                }
                else
                {
                    var request = new RenderPipeline.StandardRequest { destination = buffer };
                    if (!RenderPipeline.SupportsRenderRequest(camera, request))
                        throw new NotSupportedException("Use Game View capture for this renderer.");
                    RenderPipeline.SubmitRenderRequest(camera, request);
                }
                RenderTexture.active = buffer;
                pixels.ReadPixels(new Rect(0, 0, buffer.width, buffer.height), 0, 0, false);
            }
            finally
            {
                RenderTexture.active = previousActive;
                camera.targetTexture = previousTarget;
            }
            string name = "frame_" + Count.ToString("D6", CultureInfo.InvariantCulture) + ".png";
            byte[] png = pixels.EncodeToPNG();
            using (var file = new FileStream(Path.Combine(directory, name), FileMode.CreateNew))
                file.Write(png, 0, png.Length);
            Count++;
        }

        public void Dispose()
        {
            if (!pixels) return;
            UnityEngine.Object.DestroyImmediate(pixels);
            pixels = null;
            RenderTexture.ReleaseTemporary(buffer);
        }
    }
}
#endif
