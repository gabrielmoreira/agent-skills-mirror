# PostgreSQL module (§13.4): one managed instance per service (database per service, §10.6).
# AWS RDS shown; AKS/GKE equivalents: Azure Database for PostgreSQL / Cloud SQL.

variable "environment" { type = string }
variable "service_name" { type = string }
variable "subnet_ids" { type = list(string) }
variable "instance_class" {
  type    = string
  default = "db.t4g.micro"
}
variable "allocated_storage_gb" {
  type    = number
  default = 20
}
variable "backup_retention_days" {
  type    = number
  default = 7
}

resource "aws_db_subnet_group" "main" {
  name       = "${var.environment}-${var.service_name}"
  subnet_ids = var.subnet_ids
  tags = {
    Name        = "${var.environment}-${var.service_name}-db-subnets"
    Environment = var.environment
    Service     = var.service_name
  }
}

resource "aws_security_group" "db" {
  name        = "${var.environment}-${var.service_name}-db"
  description = "PostgreSQL for ${var.service_name} (${var.environment})"
  vpc_id      = data.aws_vpc.selected.id

  # Ingress is restricted by the caller via additional rules / SG references in the root module.
  # Default: no ingress — attach the cluster/service SG explicitly. Never 0.0.0.0/0.
  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = {
    Name        = "${var.environment}-${var.service_name}-db-sg"
    Environment = var.environment
  }
}

data "aws_vpc" "selected" {
  # Resolved from the first subnet; root module may pass vpc_id explicitly instead.
  filter {
    name   = "tag:Name"
    values = ["${var.environment}-vpc"]
  }
}

resource "aws_db_instance" "main" {
  identifier             = "${var.environment}-${var.service_name}"
  engine                 = "postgres"
  engine_version         = "16"
  instance_class         = var.instance_class
  allocated_storage      = var.allocated_storage_gb
  storage_encrypted      = true
  db_name                = replace(var.service_name, "-", "_")
  username               = "app"
  manage_master_user_password = true   # secret lives in Secrets Manager (§13.5), never in tfvars/git
  db_subnet_group_name   = aws_db_subnet_group.main.name
  vpc_security_group_ids = [aws_security_group.db.id]
  multi_az               = var.environment == "prod"
  publicly_accessible    = false
  backup_retention_period = var.backup_retention_days
  deletion_protection    = var.environment == "prod"
  skip_final_snapshot    = var.environment != "prod"
  tags = {
    Name        = "${var.environment}-${var.service_name}-db"
    Environment = var.environment
    Service     = var.service_name
  }
}

output "endpoint" { value = aws_db_instance.main.endpoint }
output "port" { value = aws_db_instance.main.port }
output "database_name" { value = aws_db_instance.main.db_name }
output "security_group_id" { value = aws_security_group.db.id }
output "master_user_secret_arn" { value = aws_db_instance.main.master_user_secret.0.secret_arn }
