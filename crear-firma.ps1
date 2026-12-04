# Crea la firma de la app de Android en tu computadora (Windows PowerShell).
# La contraseña la eliges tú; nada se envía a internet.
$secure = Read-Host "Inventa una contraseña para la firma" -AsSecureString
$file = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'editorpdf-firma.pfx'
if (Test-Path $file) { Write-Host "Ya existe $file. Se usa esa; escribe su misma contraseña." }
else {
  $cert = New-SelfSignedCertificate -Type CodeSigningCert -Subject "CN=Editor PDF" -KeyAlgorithm RSA -KeyLength 2048 `
    -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(30) -CertStoreLocation Cert:\CurrentUser\My
  Export-PfxCertificate -Cert $cert -FilePath $file -Password $secure | Out-Null
  Remove-Item "Cert:\CurrentUser\My\$($cert.Thumbprint)"
}
[Convert]::ToBase64String([IO.File]::ReadAllBytes($file)) | Set-Clipboard
Write-Host ""
Write-Host "Listo. El valor para ANDROID_KEYSTORE_B64 ya está en el portapapeles: pégalo en GitHub."
Write-Host "Guarda una copia de $file y de la contraseña: sin ellas no se puede actualizar la app."
