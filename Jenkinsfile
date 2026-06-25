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
          sh 'python -m venv .venv'
          sh '. .venv/Scripts/activate && python -m pip install --upgrade pip'
          sh '. .venv/Scripts/activate && python -m pip install -r requirements.txt'
        }
      }
    }

    stage('Build Frontend') {
      steps {
        dir('frontend') {
          sh 'npm install'
          sh 'npm run build'
        }
      }
    }

    stage('Optional: Docker Compose') {
      steps {
        sh 'docker compose build'
      }
    }
  }
}
