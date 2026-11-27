# Terraform : Infrastructure as Code(AWS)
- Instead learning about multiple clouds. learning Terraform is good enough to create the infra in all the cloud platform.
- Terraform interacts with the cloud with their respective APIs.

## Life cycle methods of Terraform
    - **terraform init**: This downloads the reuired plugins for the cloud provider and it can also download the modules of the respective cloud 

    - **terraform plan:** The will give clear structure of How is it going to create the infra but doesn't actually create the infra

    - **terraform apply:** This creates actual infra in the cloud. Once we run this command, It created the state file.

    - **terraform destroy**: This destroy the created infra.

   *When we run the "apply method" twice, it doesn't create two different infra. The infra gets created only once*

   Terraform compares the changes in the "tf" files with respect to the state file. Based on that it changes the already created resources, creates new resources etc...

   #### Important
   - State file contains sensitive information . So, we cann't directly push the file into git hub repo. For, that we store the file remotely in aws s3 Storage bucket and put the dynamo DB locking.So, that only one person can access that file at a time. In recent times S3 have a paramater use_lock which provides that feature.

   ## File Structuring

    - **terraform.tf** : This contains the version that needed for the cloud provider and also the info about the terraform

    - **main.tf**: This contains the things related to the infra 

    - **backend.tf**: This contains the Info about the remote connection with the S3 storage bucket.

    - **inputs.tf**: This contains the variables that we can use in the config files

    - **outputs.tf**: This helps access the attributes from the configuratioon 

    ## How to store the state file in the S3 storage bucket.

    - First Need to create the S3 bucket and make sure the S3 bucket stores the info as encrypted, enable versioning and block the public access.

    - **S3 backend**
        - **Create bucket:** aws s3api create-bucket --bucket NAME --region us-west-2 --create-bucket-configuration LocationConstraint=us-west-2
        - **Versioning**: aws s3api put-bucket-versioning --bucket NAME --versioning-configuration Status=Enabled

    - once the s3 bucket is ready then we can start writing the backend.tf file 

    - Once the writing the backend block then we start with the terraform init. 
        - case 1: No state file, Here it connects the local to S3 storage 
        - case 2: state file present, Here it connects the S3 storage and also keeps the copy of the state file in the S3 storage bucket.
        
         
