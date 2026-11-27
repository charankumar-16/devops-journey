terraform {
  backend "s3" {
    bucket = "my-tf-state-bucket-26-11-26"
    key = "learn-terraform/terraform.tfstate"
    region = "us-east-2"
    encrypt = true
    use_lockfile = true    
  }
}