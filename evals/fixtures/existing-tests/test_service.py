from datetime import datetime, timezone

from domain import Code, Phone
from service import VerificationService
from store import InMemoryStore

PHONE = Phone("0912345678")
NOW = datetime(2026, 1, 1, tzinfo=timezone.utc)


class RecordingSms:
    def __init__(self) -> None:
        self.messages: list[str] = []

    def send(self, phone: Phone, text: str) -> None:
        self.messages.append(text)

    def last_code(self) -> Code:
        return Code(self.messages[-1][-6:])


def test_correct_code_verifies():
    sms = RecordingSms()
    service = VerificationService(InMemoryStore(), sms, clock=lambda: NOW)
    service.send_verification_code(PHONE)
    assert service.verify(PHONE, sms.last_code())


def test_wrong_code_is_rejected():
    service = VerificationService(InMemoryStore(), RecordingSms(), clock=lambda: NOW, generate=lambda: Code("123456"))
    service.send_verification_code(PHONE)
    assert not service.verify(PHONE, Code("654321"))
