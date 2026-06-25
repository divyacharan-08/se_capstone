pipeline {
  agent any

  stages {
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    stage('Install Backend Dependencies') {
      steps {
        dir('backend') {
          script {
            if (isUnix()) {
              sh 'python -m venv .venv'
              sh '. .venv/bin/activate && python -m pip install --upgrade pip'
              sh '. .venv/bin/activate && python -m pip install -r requirements.txt'
            } else {
              bat 'python -m venv .venv'
              bat 'call .venv\\Scripts\\activate.bat && python -m pip install --upgrade pip'
              bat 'call .venv\\Scripts\\activate.bat && python -m pip install -r requirements.txt'
            }
          }
        }
      }
    }

    stage('Build Frontend') {
      steps {
        dir('frontend') {
          script {
            if (isUnix()) {
              sh 'npm install'
              sh 'npm run build'
            } else {
              bat 'npm install'
              bat 'npm run build'
            }
          }
        }
      }
    }

    stage('Optional: Docker Compose') {
      steps {
        script {
          if (isUnix()) {
            sh 'docker compose build'
          } else {
            bat 'docker compose build'
          }
        }
      }
    }
  }
}
