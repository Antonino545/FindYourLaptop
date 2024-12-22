from dataclasses import dataclass
from typing import Dict, Any


@dataclass
class Property:
    """
    Dataclass to represent a property with more robust typing and methods.
    Assumes the original Property class is replaced with this implementation.
    """
    attribute: str
    prob: float
    column: str
    index: int

    def __init__(self, attribute: str, prob: float, column: str, index: int):
        self.attribute = attribute
        self.prob = prob
        self.column = column
        self.index = index

    def to_string(self, include_column: bool = True, include_prob: bool = True, ) -> str:
        """
        Flexible string representation of the property.

        Args:
            include_column (bool): Whether to include column in the output
            include_prob (bool): Whether to include probability in the output

        Returns:
            str: Formatted property string
        """
        parts = []
        if include_column:
            parts.append(f"Col: {self.column}")
        parts.append(self.attribute)
        if include_prob:
            parts.append(f"(prob: {self.prob})")
        return ", ".join(parts)

    def to_dict(self, include_column: bool = True) -> Dict[str, Any]:
        """
        Convert property to a dictionary representation.
        """
        result = {
            "attribute": self.attribute,
            "prob": self.prob,
            "index": self.index
        }

        if include_column:
            result["column"] = self.column
        return result
