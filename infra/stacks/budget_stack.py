"""Monthly cost budget.

This is an account-wide budget, not a filter on the rickrod-fit tag.
Tag filters only work after the cost-allocation tag is activated in
Billing, which is a manual step and lags by a day. On a dedicated
account, or a quiet one, $10 of total spend is the right alarm. If the
account already spends more than that, raise the amount before deploy
or the alarm fires immediately.

Budgets themselves are free at this size. The alerts are email only.
"""

from __future__ import annotations

import aws_cdk as cdk
from aws_cdk import aws_budgets as budgets
from constructs import Construct

from stacks.config import Config


class BudgetStack(cdk.Stack):
    def __init__(self, scope: Construct, construct_id: str, *, config: Config, **kwargs: object) -> None:
        super().__init__(scope, construct_id, **kwargs)

        notifications = []
        for threshold, kind in (
            (50, "ACTUAL"),
            (80, "ACTUAL"),
            (100, "ACTUAL"),
            (100, "FORECASTED"),
        ):
            notifications.append(
                budgets.CfnBudget.NotificationWithSubscribersProperty(
                    notification=budgets.CfnBudget.NotificationProperty(
                        comparison_operator="GREATER_THAN",
                        notification_type=kind,
                        threshold=threshold,
                        threshold_type="PERCENTAGE",
                    ),
                    subscribers=[
                        budgets.CfnBudget.SubscriberProperty(
                            address=config.budget_email,
                            subscription_type="EMAIL",
                        )
                    ],
                )
            )

        budgets.CfnBudget(
            self,
            "MonthlyCost",
            budget=budgets.CfnBudget.BudgetDataProperty(
                budget_name="rickrod-fit-monthly",
                budget_type="COST",
                time_unit="MONTHLY",
                budget_limit=budgets.CfnBudget.SpendProperty(amount=10, unit="USD"),
            ),
            notifications_with_subscribers=notifications,
        )
