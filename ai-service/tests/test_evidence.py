from datetime import datetime, timedelta, timezone
import pytest
from app.evidence import select_evidence, distance_km

NOW = datetime(2026, 11, 24, 0, tzinfo=timezone.utc)


def candidate(id="station-1", kind="river_level", **changes):
    value = {"id":id, "kind":kind, "source":"SYNTHETIC manual source", "lat":3.0, "lng":101.0,
             "observed_at":(NOW-timedelta(minutes=5)).isoformat(), "issued_at":None,
             "fetched_at":NOW.isoformat(), "valid_until":None, "value":2.1, "unit":"m", "scope":"Petaling"}
    return value | changes


def select(candidates, **kwargs):
    return select_evidence(candidates, 3.0, 101.0, NOW, ["Petaling", "Selangor"], **kwargs)


def test_distance_and_station_type_limits_are_independent():
    assert distance_km(0,0,0,1) == pytest.approx(111.195, abs=.01)
    data = [candidate(str(i), lat=3+i/1000) for i in range(8)] + [candidate("rain-1", "rainfall")]
    output = select(data)
    assert [x["id"] for x in output["items"]] == ["0","1","2","3","4","rain-1"]
    assert all("lat" not in x and "lng" not in x for x in output["items"])


def test_radius_missing_coordinates_and_timestamp_boundaries():
    output = select([candidate("far",lat=4), candidate("bad",lat=None),
                     candidate("old",observed_at=(NOW-timedelta(minutes=30)).isoformat()),
                     candidate("future",observed_at=(NOW+timedelta(minutes=3)).isoformat())])
    assert [x["id"] for x in output["items"]] == ["old"]
    assert output["items"][0]["historical"] is True
    assert any("historical" in x for x in output["limitations"])


def test_clock_tolerance_two_minutes_is_allowed_but_not_more():
    output = select([candidate(observed_at=(NOW+timedelta(minutes=2)).isoformat())])
    assert len(output["items"]) == 1


def test_warning_scope_matches_district_or_territory_exactly_and_expires():
    valid = candidate("warning-1","warning",scope="Selangor",valid_until=(NOW+timedelta(hours=1)).isoformat())
    expired = candidate("warning-old","warning",valid_until=NOW.isoformat())
    wrong = candidate("warning-wrong","warning",scope="Petaling Jaya",valid_until=(NOW+timedelta(hours=1)).isoformat())
    output = select([valid,expired,wrong])
    assert [x["id"] for x in output["items"]] == ["warning-1"]
    assert output["items"][0]["scope"] == "Selangor"


def test_forecast_freshness_fifteen_minutes_and_future_period_is_distinct():
    fresh = candidate("f1","forecast", observed_at=(NOW+timedelta(hours=1)).isoformat(),valid_until=(NOW+timedelta(hours=2)).isoformat(),unit="%",value=80)
    stale = fresh | {"id":"f2", "fetched_at":(NOW-timedelta(minutes=15)).isoformat()}
    assert [x["id"] for x in select([fresh,stale])["items"]] == ["f1"]


def test_all_missing_or_missing_rescue_coordinates_is_explicit():
    assert select([])["limitations"]
    output = select_evidence([candidate()],None,None,NOW,["Petaling"])
    assert output["items"] == []
    assert output["limitations"]
