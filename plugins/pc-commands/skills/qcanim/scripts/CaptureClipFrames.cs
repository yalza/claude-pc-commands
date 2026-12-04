using System;
using System.Globalization;
using System.IO;
using System.Linq;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;

namespace PcCommands.AnimationPreview
{
    public static class CaptureClipFrames
    {
        // The caller owns the preview scene, its camera, lighting and disposable target.
        public static int Write(GameObject target, AnimationClip clip, Camera camera,
            string directory, int width, int height, int fps)
        {
            if (!target || !clip || !camera || clip.length <= 0 || width <= 0 || height <= 0 || fps <= 0)
                throw new ArgumentException("Supply a target, a non-empty clip, a camera and positive capture settings.");
            if (!EditorSceneManager.IsPreviewScene(target.scene) || camera.gameObject.scene != target.scene)
                throw new ArgumentException("Place the target and camera in the same disposable preview scene.");
            if (GraphicsSettings.currentRenderPipeline != null || clip.humanMotion)
                throw new NotSupportedException("Use Game View recording for SRP or Humanoid playback.");
            if (!Path.IsPathRooted(directory))
                throw new ArgumentException("Supply an absolute output directory.");
            Directory.CreateDirectory(directory);
            if (Directory.EnumerateFileSystemEntries(directory).Any())
                throw new IOException("Use an empty directory for each take.");

            // Sample [0, length). A loop begins again on the next frame.
            float exactFrames = clip.length * fps;
            int nearest = Mathf.RoundToInt(exactFrames);
            int count = Mathf.Max(1, Mathf.Abs(exactFrames - nearest) < 0.0001f ? nearest : Mathf.CeilToInt(exactFrames));
            var lastActive = RenderTexture.active;
            var lastTarget = camera.targetTexture;
            var lastScene = camera.scene;
            var buffer = RenderTexture.GetTemporary(width, height, 24, RenderTextureFormat.ARGB32);
            Texture2D pixels = null;
            try
            {
                pixels = new Texture2D(width, height, TextureFormat.RGBA32, false);
                camera.scene = target.scene;
                camera.targetTexture = buffer;
                for (int i = 0; i < count; i++)
                {
                    clip.SampleAnimation(target, i / (float)fps);
                    camera.Render();
                    RenderTexture.active = buffer;
                    pixels.ReadPixels(new Rect(0, 0, width, height), 0, 0, false);
                    string name = "frame_" + i.ToString("D6", CultureInfo.InvariantCulture) + ".png";
                    using (var file = new FileStream(Path.Combine(directory, name), FileMode.CreateNew))
                    {
                        byte[] png = pixels.EncodeToPNG();
                        file.Write(png, 0, png.Length);
                    }
                }
                return count;
            }
            finally
            {
                camera.targetTexture = lastTarget;
                camera.scene = lastScene;
                RenderTexture.active = lastActive;
                RenderTexture.ReleaseTemporary(buffer);
                if (pixels) UnityEngine.Object.DestroyImmediate(pixels);
            }
        }
    }
}
