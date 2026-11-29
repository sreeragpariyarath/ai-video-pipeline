param(
  [Parameter(Mandatory = $true)][string]$TextFile,
  [Parameter(Mandatory = $true)][string]$WavFile,
  [Parameter(Mandatory = $true)][string]$TimingFile,
  [int]$Rate = 0
)
# Offline placeholder voice (Windows speech) that also reports when each word starts.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
Add-Type -ReferencedAssemblies System.Speech -TypeDefinition @'
using System.Collections.Generic;
using System.Globalization;
using System.Speech.AudioFormat;
using System.Speech.Synthesis;

public static class TimedSpeech {
  public static string[] Speak(string text, string wav, int rate) {
    var words = new List<string>();
    using (var synth = new SpeechSynthesizer()) {
      synth.Rate = rate;
      synth.SetOutputToWaveFile(wav, new SpeechAudioFormatInfo(16000, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
      synth.SpeakProgress += (s, e) => words.Add(
        e.AudioPosition.TotalSeconds.ToString("F3", CultureInfo.InvariantCulture) + "\t" + e.Text);
      synth.Speak(text);
    }
    return words.ToArray();
  }
}
'@
$text = (Get-Content -LiteralPath $TextFile -Raw -Encoding UTF8).Trim()
$lines = [TimedSpeech]::Speak($text, $WavFile, $Rate)
[IO.File]::WriteAllLines($TimingFile, [string[]]$lines)
