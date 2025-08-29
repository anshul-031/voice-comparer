# Voice Analysis Service Setup Guide

This document provides detailed instructions for setting up external voice analysis services with the Voice Comparer application.

## Overview

The Voice Comparer supports multiple cloud-based voice analysis services. You only need to configure ONE of these services to get real voice analysis capabilities. If none are configured, the application will use a mock service for demonstration purposes.

## Service Options

### 1. Microsoft Azure Speech Services (Recommended)

Azure offers robust speaker verification capabilities with high accuracy.

#### Setup Steps:

1. **Create Azure Account**
   - Go to [Azure Portal](https://portal.azure.com)
   - Sign up for a free account (includes $200 credit)

2. **Create Speech Service Resource**
   ```bash
   # Via Azure CLI (optional)
   az cognitiveservices account create \
     --name "voice-comparer-speech" \
     --resource-group "voice-comparer-rg" \
     --kind "SpeechServices" \
     --sku "F0" \
     --location "eastus"
   ```

3. **Get Credentials**
   - Navigate to your Speech Service resource
   - Go to "Keys and Endpoint"
   - Copy Key 1 and Region

4. **Configure Environment Variables**
   ```env
   AZURE_SPEECH_KEY=your_key_here
   AZURE_SPEECH_REGION=eastus
   ```

#### Pricing:
- Free tier: 5,000 transactions/month
- Standard tier: $1 per 1,000 transactions

### 2. Google Cloud Speech-to-Text

Google's speech recognition with speaker diarization capabilities.

#### Setup Steps:

1. **Create Google Cloud Project**
   - Go to [Google Cloud Console](https://console.cloud.google.com)
   - Create a new project

2. **Enable Speech-to-Text API**
   ```bash
   gcloud services enable speech.googleapis.com
   ```

3. **Create Service Account**
   ```bash
   gcloud iam service-accounts create voice-comparer \
     --display-name="Voice Comparer Service"
   ```

4. **Download Credentials**
   ```bash
   gcloud iam service-accounts keys create credentials.json \
     --iam-account=voice-comparer@your-project-id.iam.gserviceaccount.com
   ```

5. **Configure Environment Variables**
   ```env
   GOOGLE_CLOUD_PROJECT_ID=your-project-id
   GOOGLE_APPLICATION_CREDENTIALS=./credentials.json
   ```

#### Pricing:
- Free tier: 60 minutes/month
- Standard tier: $0.006 per 15 seconds

### 3. Amazon Transcribe

AWS speech recognition with speaker identification.

#### Setup Steps:

1. **Create AWS Account**
   - Go to [AWS Console](https://aws.amazon.com)
   - Sign up for free tier

2. **Create IAM User**
   ```bash
   aws iam create-user --user-name voice-comparer
   ```

3. **Attach Policies**
   ```bash
   aws iam attach-user-policy \
     --user-name voice-comparer \
     --policy-arn arn:aws:iam::aws:policy/AmazonTranscribeFullAccess
   ```

4. **Create Access Keys**
   ```bash
   aws iam create-access-key --user-name voice-comparer
   ```

5. **Configure Environment Variables**
   ```env
   AWS_ACCESS_KEY_ID=your_access_key
   AWS_SECRET_ACCESS_KEY=your_secret_key
   AWS_REGION=us-east-1
   ```

#### Pricing:
- Free tier: 60 minutes/month for 12 months
- Standard tier: $0.024 per minute

## Configuration

### Environment Variables

Create a `.env.local` file in your project root:

```env
# Choose ONE of the following configurations:

# Option 1: Azure (Recommended)
AZURE_SPEECH_KEY=your_azure_key
AZURE_SPEECH_REGION=your_region

# Option 2: Google Cloud
# GOOGLE_CLOUD_PROJECT_ID=your_project_id
# GOOGLE_APPLICATION_CREDENTIALS=./path/to/credentials.json

# Option 3: AWS
# AWS_ACCESS_KEY_ID=your_access_key
# AWS_SECRET_ACCESS_KEY=your_secret_key
# AWS_REGION=us-east-1
```

### Service Priority

The application will automatically select the first available service in this order:
1. Azure Speech Services
2. Google Cloud Speech-to-Text
3. Amazon Transcribe
4. Mock Service (fallback)

## Testing Your Setup

1. **Check Service Status**
   ```bash
   curl http://localhost:3000/api/status
   ```

2. **Test Voice Comparison**
   - Upload two audio files
   - Click "Compare Voices"
   - Check for real analysis results vs mock results

## Troubleshooting

### Common Issues

1. **"Mock service only" message**
   - Check environment variables are set correctly
   - Restart the development server
   - Verify API credentials are valid

2. **Azure errors**
   - Verify region format (e.g., "eastus", not "East US")
   - Check quota limits in Azure portal
   - Ensure Speech Services resource is active

3. **Google Cloud errors**
   - Verify service account has proper permissions
   - Check credentials.json file path
   - Ensure Speech-to-Text API is enabled

4. **AWS errors**
   - Verify IAM user has Transcribe permissions
   - Check region is supported
   - Ensure access keys are active

### Debug Commands

```bash
# Check environment variables
npm run dev -- --inspect

# Test API endpoint
curl -X GET http://localhost:3000/api/compare-voices

# View application logs
npm run dev 2>&1 | grep -i error
```

## Security Best Practices

1. **Never commit credentials** to version control
2. **Use environment variables** for all sensitive data
3. **Rotate API keys** regularly
4. **Monitor usage** to detect anomalies
5. **Use least privilege** IAM policies

## Performance Optimization

1. **File size**: Keep audio files under 5MB for best performance
2. **Duration**: 30 seconds to 5 minutes is optimal
3. **Format**: WAV and MP3 work best
4. **Compression**: Use moderate compression for faster uploads

## Cost Management

1. **Monitor usage** in cloud provider dashboards
2. **Set billing alerts** for unexpected costs
3. **Use free tiers** for development and testing
4. **Implement caching** for repeated analyses

## Support

- **Azure**: [Azure Speech Services Documentation](https://docs.microsoft.com/en-us/azure/cognitive-services/speech-service/)
- **Google**: [Speech-to-Text Documentation](https://cloud.google.com/speech-to-text/docs)
- **AWS**: [Amazon Transcribe Documentation](https://docs.aws.amazon.com/transcribe/)

For application-specific issues, check the main README.md file.
