# Broker module (§13.4): one org-wide broker choice per environment.
# AWS Amazon MQ (RabbitMQ) shown. Kafka equivalent: Amazon MSK (aws_msk_cluster).
# Azure equivalent: Service Bus namespace. Keep ONE choice org-wide (§10.6).

variable "environment" { type = string }
variable "subnet_ids" { type = list(string) }
variable "instance_type" {
  type    = string
  default = "mq.t3.micro"
}

resource "aws_security_group" "broker" {
  name        = "${var.environment}-broker"
  description = "Message broker (${var.environment}) — restrict ingress to service SGs in root module"
  vpc_id      = data.aws_vpc.selected.id

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
  tags = {
    Name        = "${var.environment}-broker-sg"
    Environment = var.environment
  }
}

data "aws_vpc" "selected" {
  filter {
    name   = "tag:Name"
    values = ["${var.environment}-vpc"]
  }
}

resource "aws_mq_broker" "main" {
  broker_name        = "${var.environment}-broker"
  engine_type        = "RabbitMQ"
  engine_version     = "3.13"
  host_instance_type = var.instance_type
  subnet_ids         = var.subnet_ids
  security_groups    = [aws_security_group.broker.id]
  deployment_mode    = var.environment == "prod" ? "CLUSTER_MULTI_AZ" : "SINGLE_INSTANCE"
  publicly_accessible = false

  user {
    username = "app"
    # Password is generated into Secrets Manager by the root module (§13.5) — never hardcode.
    password = var.broker_password
  }

  tags = {
    Name        = "${var.environment}-broker"
    Environment = var.environment
  }
}

variable "broker_password" {
  type      = string
  sensitive = true
  # Supplied from CI secret store / generated + stored in Secrets Manager. Never commit a value.
}

output "broker_id" { value = aws_mq_broker.main.id }
output "amqp_endpoint" { value = aws_mq_broker.main.instances.0.endpoints.0 }
output "security_group_id" { value = aws_security_group.broker.id }
