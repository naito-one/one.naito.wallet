# Java and the Android SDK, to build the Android app without installing either. Used by android.sh
FROM eclipse-temurin:21-jdk

ENV ANDROID_HOME=/opt/android-sdk
RUN apt-get update \
  && apt-get install -y --no-install-recommends unzip \
  && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-13114758_latest.zip -o /tmp/tools.zip \
  && mkdir -p $ANDROID_HOME/cmdline-tools \
  && unzip -q /tmp/tools.zip -d $ANDROID_HOME/cmdline-tools \
  && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest \
  && rm /tmp/tools.zip
# compileSdkVersion in frontend/android/variables.gradle, and what its Android Gradle plugin needs
RUN yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses > /dev/null \
  && $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platforms;android-36" "build-tools;35.0.0" "platform-tools" \
  # the build runs as the host's user, and Gradle installs any package missing above
  && chmod -R a+rwX $ANDROID_HOME
