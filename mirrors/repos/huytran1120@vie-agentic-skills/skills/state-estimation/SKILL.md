---
name: state-estimation
description: State estimation filters: Kalman, EKF, UKF, complementary. Use for IMU/odometry/GPS fusion.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Linear Kalman

Use when the model is linear-Gaussian. Propagate covariance; keep R/Q tuned from real noise, not fantasy.

## EKF / UKF

- **EKF:** linearize f/h with Jacobians; watch linearization error.
- **UKF:** sigma-point propagation when Jacobians are ugly or nonlinearity is moderate.

## Complementary / simpler

Angle from gyro+accel often starts as a complementary filter before a full EKF.

## Practice

- Validate on recorded logs before closed-loop control.
- Gate outliers (innovation checks).
- Document frame conventions (ENU/NED, body vs world).
