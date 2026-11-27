provider "aws" {
    region = "us-east-2"
  
}
resource "aws_s3_bucket" "state_file" {
    bucket = "my-tf-state-bucket-26-11-26"
}


resource "aws_s3_bucket_public_access_block" "name" {
    bucket = aws_s3_bucket.state_file.id


    block_public_acls       = true
    block_public_policy     = true
    ignore_public_acls      = true
    restrict_public_buckets = true

  
}

resource "aws_kms_key" "mykey" {
  description             = "This key is used to encrypt bucket objects"
  deletion_window_in_days = 10
}

resource "aws_s3_bucket_server_side_encryption_configuration" "example1" {
  bucket = aws_s3_bucket.state_file.id

  rule {
    apply_server_side_encryption_by_default {
      kms_master_key_id = aws_kms_key.mykey.arn
      sse_algorithm     = "aws:kms"
    }
  }
}



resource "aws_s3_bucket_versioning" "versioning_example" {
  bucket = aws_s3_bucket.state_file.id
  versioning_configuration {
    status = "Enabled"
  }
}
