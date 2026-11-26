REALTY CRM - ANDROID APP (APK)
==============================
This folder is the Android app project. GitHub builds the APK for you for free.

BEFORE BUILDING
  Open  app/src/main/res/values/config.xml  and fill in:
   - app_name : your company name
   - app_url  : your Google Apps Script Web app URL (ends with /exec)

BUILD ON GITHUB (no software needed)
  1. Create a free account at github.com
  2. New repository -> name it "realty-crm-app" -> choose PRIVATE -> Create
  3. "uploading an existing file" -> drag ALL files and folders of this project in -> Commit
  4. Make sure the file  .github/workflows/build-apk.yml  exists in the repository.
     If not: Add file -> Create new file -> name: .github/workflows/build-apk.yml
     -> paste the contents of build-apk.yml (in this folder) -> Commit
  5. Open the "Actions" tab -> "Build APK" -> wait ~5 minutes for the green tick
  6. Click the finished run -> under "Artifacts" download "RealtyCRM-APK" (zip)
  7. Unzip -> RealtyCRM.apk -> send to phones (WhatsApp / Drive) and install

Every time you change a file and commit, GitHub builds a new APK automatically.
Note: this build uses a test signing key, so when a new version is built you may need to uninstall the old app first.
