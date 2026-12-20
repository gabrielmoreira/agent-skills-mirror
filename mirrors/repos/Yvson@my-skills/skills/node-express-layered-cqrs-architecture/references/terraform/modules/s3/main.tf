# S3 module (§13.4): bucket per service, versioning, encryption, lifecycle, least-privilege policy.
# Adobe S3Mock locally (§13.9) mirrors this shape (initial buckets via `initialBuckets`).

variable "environment" { type = string }
variable "service_name" { type = string }
variable "service_role_arn" {
  type        = string
  description = "IAM role of the owning service — the ONLY principal granted access"
}
variable "temp_prefix_days" {
  type    = number
  default = 7
  description = "Expire objects under tmp/ after N days (orphaned presigned uploads)"
}

resource "aws_s3_bucket" "main" {
  bucket = "${var.environment}-${var.service_name}-files"
  tags = {
    Name        = "${var.environment}-${var.service_name}-files"
    Environment = var.environment
    Service     = var.service_name
  }
}

resource "aws_s3_bucket_versioning" "main" {
  bucket = aws_s3_bucket.main.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "main" {
  bucket = aws_s3_bucket.main.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

resource "aws_s3_bucket_public_access_block" "main" {
  bucket                  = aws_s3_bucket.main.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "main" {
  bucket = aws_s3_bucket.main.id

  rule {
    id     = "expire-temp-uploads"
    status = "Enabled"
    filter {
      prefix = "tmp/"
    }
    expiration {
      days = var.temp_prefix_days
    }
  }

  rule {
    id     = "noncurrent-version-cleanup"
    status = "Enabled"
    filter {
      prefix = ""
    }
    noncurrent_version_expiration {
      noncurrent_days = 90
    }
  }
}

resource "aws_s3_bucket_policy" "service_only" {
  bucket = aws_s3_bucket.main.id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "ServiceAccessOnly"
        Effect    = "Allow"
        Principal = { AWS = var.service_role_arn }
        Action = [
          "s3:PutObject",
          "s3:GetObject",
          "s3:DeleteObject",
          "s3:ListBucket"
        ]
        Resource = [
          aws_s3_bucket.main.arn,
          "${aws_s3_bucket.main.arn}/*"
        ]
      }
    ]
  })
}

output "bucket_name" { value = aws_s3_bucket.main.id }
output "bucket_arn" { value = aws_s3_bucket.main.arn }
